const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_v3_hims_suite_12345';

const TEST_V3_URI = 'mongodb://127.0.0.1:27017/smart_hospital_v3_test';

const connectDB = require('../config/db');
const { createApp } = require('../app');
const { computeTotpAtCounter, encryptField, decryptField } = require('../utils/cryptoHelper');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Prescription = require('../models/Prescription');
const Admission = require('../models/Admission');
const WardBed = require('../models/WardBed');
const Medicine = require('../models/Medicine');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const DispenseRecord = require('../models/DispenseRecord');
const EmergencyCase = require('../models/EmergencyCase');
const Ambulance = require('../models/Ambulance');
const StaffRecord = require('../models/StaffRecord');
const Asset = require('../models/Asset');
const Consent = require('../models/Consent');
const Feedback = require('../models/Feedback');
const Branch = require('../models/Branch');
const Referral = require('../models/Referral');
const EhrDocument = require('../models/EhrDocument');
const LabResult = require('../models/LabResult');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const Session = require('../models/Session');

describe('Enterprise HIMS v3.0 Integration & Security Tests', () => {
  let app;
  let adminToken;
  let adminRefreshToken;
  let doctorToken;
  let patientToken;
  let patientId;
  let branchId;
  let medicineId;
  let supplierId;
  let ambulanceId;

  before(async () => {
    await connectDB(TEST_V3_URI);
    await Promise.all([
      User.deleteMany({}),
      Patient.deleteMany({}),
      Prescription.deleteMany({}),
      Admission.deleteMany({}),
      WardBed.deleteMany({}),
      Medicine.deleteMany({}),
      Supplier.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      DispenseRecord.deleteMany({}),
      EmergencyCase.deleteMany({}),
      Ambulance.deleteMany({}),
      StaffRecord.deleteMany({}),
      Asset.deleteMany({}),
      Consent.deleteMany({}),
      Feedback.deleteMany({}),
      Branch.deleteMany({}),
      Referral.deleteMany({}),
      EhrDocument.deleteMany({}),
      LabResult.deleteMany({}),
      Appointment.deleteMany({}),
      Invoice.deleteMany({}),
      Session.deleteMany({}),
    ]);

    const salt = await bcrypt.genSalt(10);
    const patient = await Patient.create({
      patientId: 'PAT-V3-001',
      firstName: 'Kavya',
      lastName: 'Nair',
      age: 48,
      gender: 'Female',
      dateOfBirth: '1978-05-12',
      bloodGroup: 'B+',
      phone: '9845012345',
      email: 'kavya.v3@example.com',
      city: 'Bengaluru',
      allergies: ['Penicillin'],
      chronicConditions: ['Hypertension'],
      clinicalNotes: 'Monitor renal baseline carefully',
    });
    patientId = patient._id.toString();

    await Prescription.create({
      prescriptionId: 'RX-V3-001',
      patientId: patient._id,
      doctorName: 'Dr. Test',
      medicineName: 'Losartan',
      dosage: '50mg',
      frequency: 'Once daily',
      duration: '30 days',
    });

    await User.create([
      {
        name: 'Super Admin',
        email: 'superadmin@v3test.com',
        password: await bcrypt.hash('superadmin123', salt),
        role: 'super_admin',
        department: 'Central HQ',
      },
      {
        name: 'Dr. V3',
        email: 'doctor@v3test.com',
        password: await bcrypt.hash('doctor123', salt),
        role: 'doctor',
        department: 'Cardiology',
      },
      {
        name: 'Kavya Nair',
        email: 'patient@v3test.com',
        password: await bcrypt.hash('patient123', salt),
        role: 'patient',
        patientId: patient._id,
      },
    ]);

    app = createApp({ serveStatic: false });

    const aLogin = await request(app).post('/api/auth/login').send({ email: 'superadmin@v3test.com', password: 'superadmin123' });
    adminToken = aLogin.body.token;
    adminRefreshToken = aLogin.body.refreshToken;

    const dLogin = await request(app).post('/api/auth/login').send({ email: 'doctor@v3test.com', password: 'doctor123' });
    doctorToken = dLogin.body.token;

    const pLogin = await request(app).post('/api/auth/login').send({ email: 'patient@v3test.com', password: 'patient123' });
    patientToken = pLogin.body.token;
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it('encrypts sensitive fields with AES-256-GCM and exposes OpenAPI docs & JSON', async () => {
    const cipher = encryptField('Confidential medical summary');
    assert.ok(cipher.startsWith('enc:v1:'));
    assert.equal(decryptField(cipher), 'Confidential medical summary');

    const res = await request(app).get('/api/openapi.json');
    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, '3.0.3');
  });

  it('rotates refresh tokens, issues Email OTP, lists sessions, and handles 2FA TOTP login', async () => {
    const refRes = await request(app).post('/api/auth/refresh').send({ refreshToken: adminRefreshToken });
    assert.equal(refRes.status, 200);
    assert.ok(refRes.body.token);
    assert.notEqual(refRes.body.refreshToken, adminRefreshToken);

    const otpReq = await request(app).post('/api/auth/otp/request').set('Authorization', `Bearer ${patientToken}`);
    assert.equal(otpReq.status, 200);
    assert.ok(otpReq.body.previewOtp);

    const otpVerify = await request(app)
      .post('/api/auth/otp/verify')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ otp: otpReq.body.previewOtp });
    assert.equal(otpVerify.status, 200);
    assert.equal(otpVerify.body.emailVerified, true);

    const setup2fa = await request(app).post('/api/auth/2fa/setup').set('Authorization', `Bearer ${doctorToken}`);
    assert.equal(setup2fa.status, 200);
    const secret = setup2fa.body.secret;
    const code = computeTotpAtCounter(secret, Math.floor(Date.now() / 1000 / 30));

    const enable2fa = await request(app)
      .post('/api/auth/2fa/verify')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ token: code, enable: true });
    assert.equal(enable2fa.status, 200);
    assert.equal(enable2fa.body.twoFactorEnabled, true);

    const step1 = await request(app).post('/api/auth/login').send({ email: 'doctor@v3test.com', password: 'doctor123' });
    assert.equal(step1.body.requiresTwoFactor, true);

    const step2 = await request(app).post('/api/auth/login').send({ email: 'doctor@v3test.com', password: 'doctor123', totpCode: code });
    assert.equal(step2.status, 200);
    assert.ok(step2.body.token);

    const sessionsRes = await request(app).get('/api/auth/sessions').set('Authorization', `Bearer ${doctorToken}`);
    assert.equal(sessionsRes.status, 200);
    assert.ok(Array.isArray(sessionsRes.body) && sessionsRes.body.length >= 1);
  });

  it('runs AI Clinical Decision Support, Research Medical Imaging, and Patient Chatbot', async () => {
    const cdssRes = await request(app)
      .post('/api/ai/cdss/analyze')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId,
        symptoms: ['Fever', 'Persistent cough', 'Chest pain'],
        vitals: { bloodPressure: '165/102', heartRate: 118, temperature: 102.1, oxygenSat: 91 },
      });
    assert.equal(cdssRes.status, 200);
    assert.ok(cdssRes.body.riskScore >= 50);
    assert.ok(cdssRes.body.differentialDiagnoses.length > 0);

    const imgRes = await request(app)
      .post('/api/ai/imaging/analyze')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ modality: 'X-Ray', bodyRegion: 'Chest', clinicalNotes: 'Fever cough opacity' });
    assert.equal(imgRes.status, 200);
    assert.ok(imgRes.body.disclaimer.includes('RESEARCH-ORIENTED'));

    const botRes = await request(app)
      .post('/api/ai/chatbot')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ message: 'Show my prescriptions please' });
    assert.equal(botRes.status, 200);
    assert.ok(botRes.body.reply.includes('Losartan'));
  });

  it('uploads EHR documents and creates tokenized hospital share links', async () => {
    const up = await request(app)
      .post('/api/ehr')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ patientId, docType: 'Discharge Summary', title: 'Cardiac Discharge Note', summary: 'Stable' });
    assert.equal(up.status, 201);

    const share = await request(app)
      .post(`/api/ehr/${up.body._id}/share`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ targetHospital: 'Partner Heart Institute', expiresHours: 72 });
    assert.equal(share.status, 200);
    assert.ok(share.body.shareToken);
  });

  it('handles Pharmacy suppliers, purchase orders, interaction warnings, and auto GST invoicing', async () => {
    const sup = await request(app)
      .post('/api/pharmacy/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'MedCore Wholesale', phone: '9845098765', gstin: '29ABCDE1234F1Z5' });
    assert.equal(sup.status, 201);
    supplierId = sup.body._id;

    const med = await request(app)
      .post('/api/pharmacy/medicines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Ibuprofen',
        genericName: 'Ibuprofen',
        batchNumber: 'BATCH-991',
        expiryDate: '2027-12-31',
        stockQuantity: 30,
        reorderLevel: 10,
        unitPrice: 50,
        supplierId,
      });
    assert.equal(med.status, 201);
    medicineId = med.body._id;

    const po = await request(app)
      .post('/api/pharmacy/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ supplierId, items: [{ medicineId, medicineName: 'Ibuprofen', quantity: 20, unitCost: 30 }] });
    assert.equal(po.status, 201);

    const rec = await request(app)
      .post(`/api/pharmacy/purchase-orders/${po.body._id}/receive`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(rec.status, 200);
    assert.equal(rec.body.status, 'Received');

    const medList = await request(app)
      .get('/api/pharmacy/medicines?alertOnly=false&limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(medList.status, 200);
    assert.ok(Array.isArray(medList.body.medicines) && medList.body.medicines.length >= 1);

    const medAlertList = await request(app)
      .get('/api/pharmacy/medicines?alertOnly=true&limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(medAlertList.status, 200);

    // Dispense Ibuprofen to patient on Losartan -> should trigger interaction warning & decrement stock
    const disp = await request(app)
      .post('/api/pharmacy/dispense')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ patientId, medicineId, quantity: 5, autoBill: true });
    assert.equal(disp.status, 201);
    assert.ok(disp.body.interactionWarnings.some((w) => w.includes('Losartan') || w.includes('NSAID')));
    assert.equal(disp.body.invoiceCreated, true);
  });

  it('manages LIMS barcodes, WardBeds, Emergency triage, Staff HR, Branches, Consents, Feedback & Analytics', async () => {
    const lab = await request(app)
      .post('/api/labs')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ patientId, testName: 'CBC', category: 'Blood', result: '13.8', status: 'Normal', workflowStatus: 'Sample Collected' });
    assert.equal(lab.status, 201);
    assert.ok(lab.body.barcode);

    const bed = await request(app)
      .post('/api/inpatient/beds')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bedNumber: 'ICU-V3-01', wardName: 'ICU Wing', wardType: 'ICU', hasVentilator: true });
    assert.equal(bed.status, 201);

    const amb = await request(app)
      .post('/api/emergency/ambulances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ vehicleNumber: 'KA-01-V3-108', driverName: 'Suresh', driverPhone: '9845011122', currentLocation: 'HQ Bay' });
    assert.equal(amb.status, 201);
    ambulanceId = amb.body._id;

    const emg = await request(app)
      .post('/api/emergency/cases')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ patientName: 'Trauma Case', triageLevel: 'ESI-1 Resuscitation', chiefComplaint: 'Chest pain', ambulanceId });
    assert.equal(emg.status, 201);

    const staff = await request(app)
      .post('/api/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Nurse Rekha', role: 'Nurse', department: 'ICU', email: 'rekha@v3test.com', phone: '9845099112' });
    assert.equal(staff.status, 201);
    const clk = await request(app)
      .post(`/api/staff/${staff.body._id}/attendance`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(clk.status, 200);
    assert.equal(clk.body.attendanceLogs.length, 1);

    const branch = await request(app)
      .post('/api/network/branches')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Smart Hospital — Hyderabad', city: 'Hyderabad', state: 'Telangana' });
    assert.equal(branch.status, 201);
    branchId = branch.body._id;

    const consent = await request(app)
      .post('/api/engagement/consents')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ consentType: 'Telemedicine', title: 'Telehealth Privacy Consent' });
    assert.equal(consent.status, 201);

    const fb = await request(app)
      .post('/api/engagement/feedback')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ category: 'Doctor Review', rating: 5, comments: 'Excellent service' });
    assert.equal(fb.status, 201);

    const report = await request(app)
      .post('/api/reports/query')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ collection: 'patients', groupBy: 'city', metric: 'count' });
    assert.equal(report.status, 200);
    assert.ok(Array.isArray(report.body.rows));

    const pred = await request(app).get('/api/analytics/predictive').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(pred.status, 200);
    assert.ok(pred.body.bedOccupancyForecast);

    const bkp = await request(app).get('/api/system/backup').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(bkp.status, 200);
    assert.equal(bkp.body.format, 'AES-256-GCM');

    const dry = await request(app)
      .post('/api/system/restore')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ encryptedPayload: bkp.body.encryptedPayload, dryRun: true });
    assert.equal(dry.status, 200);
    assert.equal(dry.body.dryRun, true);
  });
});
