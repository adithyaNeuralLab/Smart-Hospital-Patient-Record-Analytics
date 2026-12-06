const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_integration_suite_12345';

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital_test';

const connectDB = require('../config/db');
const { createApp } = require('../app');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');

describe('Backend Integration & Security Tests', () => {
  let app;
  let adminToken;
  let doctorToken;
  let patientToken;
  let createdPatientId;
  let createdAdmissionId;
  let createdAppointmentId;
  let createdInvoiceId;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Patient.deleteMany({}),
      Doctor.deleteMany({}),
      MedicalRecord.deleteMany({}),
      LabResult.deleteMany({}),
      Admission.deleteMany({}),
      Prescription.deleteMany({}),
      Appointment.deleteMany({}),
      Invoice.deleteMany({}),
    ]);

    const salt = await bcrypt.genSalt(10);
    await User.create([
      {
        name: 'Test Admin',
        email: 'admin@test.com',
        password: await bcrypt.hash('admin123', salt),
        role: 'admin',
        department: 'Administration',
      },
      {
        name: 'Dr. Test',
        email: 'doctor@test.com',
        password: await bcrypt.hash('doctor123', salt),
        role: 'doctor',
        department: 'Cardiology',
      },
    ]);

    app = createApp({ serveStatic: false });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('GET /api/health reports connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('Auth: login works and rejects invalid credentials', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'wrong' });
    assert.equal(bad.status, 401);

    const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'admin123' });
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.token);
    adminToken = adminRes.body.token;

    const docRes = await request(app).post('/api/auth/login').send({ email: 'doctor@test.com', password: 'doctor123' });
    assert.equal(docRes.status, 200);
    doctorToken = docRes.body.token;
  });

  it('Security: public /api/auth/register blocks admin privilege escalation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'patient@test.com',
      password: 'password123',
      role: 'admin',
      age: 29,
      gender: 'Female',
      bloodGroup: 'A+',
      phone: '9876543210',
      city: 'Delhi',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.role, 'patient');
    assert.ok(res.body.patientId);
    patientToken = res.body.token;
  });

  it('Patients CRUD, mass assignment prevention, and RBAC', async () => {
    // Unauthenticated blocked
    const unauth = await request(app).get('/api/patients');
    assert.equal(unauth.status, 401);

    // Doctor creates a new patient
    const createRes = await request(app)
      .post('/api/patients')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        firstName: 'Rohan',
        lastName: 'Verma',
        age: 42,
        gender: 'Male',
        bloodGroup: 'B+',
        phone: '9811122233',
        city: 'Mumbai',
        insuranceType: 'Private',
      });
    assert.equal(createRes.status, 201);
    assert.match(createRes.body.patientId, /^PAT-/);
    createdPatientId = createRes.body._id;

    // Mass assignment attempt: cannot overwrite patientId on update
    const origPatId = createRes.body.patientId;
    const updRes = await request(app)
      .put(`/api/patients/${createdPatientId}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ city: 'Pune', patientId: 'PAT-HACKED' });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.city, 'Pune');
    assert.equal(updRes.body.patientId, origPatId);

    // Patient isolation: patient user cannot access Rohan's 360 profile
    const crossAccess = await request(app)
      .get(`/api/patients/${createdPatientId}`)
      .set('Authorization', `Bearer ${patientToken}`);
    assert.equal(crossAccess.status, 403);

    // Patient cannot create or delete patients
    const patientCreate = await request(app)
      .post('/api/patients')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ firstName: 'X', age: 20, gender: 'Male', bloodGroup: 'O+', phone: '9800000000', city: 'Mumbai' });
    assert.equal(patientCreate.status, 403);

    // Invalid ObjectId returns 400 instead of 500
    const badId = await request(app)
      .get('/api/patients/invalid-id-123')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(badId.status, 400);
  });

  it('Security: NoSQL operator injection and ReDoS search are neutralized', async () => {
    const nosqlLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $gt: '' } });
    assert.equal(nosqlLogin.status, 400);

    const redosSearch = await request(app)
      .get('/api/patients')
      .query({ search: '((((a+)+)+)+)[(' })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(redosSearch.status, 200);
  });

  it('Clinical modules: Doctors, Records, Labs, Admissions, Prescriptions', async () => {
    const docCreate = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        firstName: 'Ananya',
        lastName: 'Sen',
        email: 'ananya@test.com',
        phone: '9820099999',
        department: 'Neurology',
        specialization: 'Neurologist',
      });
    assert.equal(docCreate.status, 201);

    const mrCreate = await request(app)
      .post('/api/medical-records')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        doctorName: 'Dr. Ananya Sen',
        department: 'Neurology',
        diagnosis: 'Migraine',
        symptoms: ['Headache', 'Nausea'],
        vitalSigns: { bloodPressure: '120/80', heartRate: 76, temperature: 98.4, oxygenSat: 99 },
      });
    assert.equal(mrCreate.status, 201);

    const labCreate = await request(app)
      .post('/api/labs')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        testName: 'CBC',
        category: 'Blood',
        result: '14.2 g/dL',
        status: 'Normal',
      });
    assert.equal(labCreate.status, 201);

    const admCreate = await request(app)
      .post('/api/admissions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        department: 'Neurology',
        doctorName: 'Dr. Ananya Sen',
        roomNumber: 'Room-302',
        diagnosis: 'Migraine',
        admissionDate: '2026-11-01',
      });
    assert.equal(admCreate.status, 201);
    createdAdmissionId = admCreate.body._id;

    // Discharge computes lengthOfStay automatically
    const dischargeRes = await request(app)
      .put(`/api/admissions/${createdAdmissionId}`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ status: 'Discharged', dischargeDate: '2026-11-05' });
    assert.equal(dischargeRes.status, 200);
    assert.equal(dischargeRes.body.lengthOfStay, 4);

    const rxCreate = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        doctorName: 'Dr. Ananya Sen',
        medicineName: 'Sumatriptan',
        dosage: '50mg',
      });
    assert.equal(rxCreate.status, 201);
  });

  it('New modules: Appointments & Billing Invoices lifecycle', async () => {
    const aptRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        doctorName: 'Dr. Ananya Sen',
        department: 'Neurology',
        appointmentDate: '2026-12-15',
        timeSlot: '10:30 AM',
        type: 'Consultation',
      });
    assert.equal(aptRes.status, 201);
    assert.match(aptRes.body.appointmentId, /^APT-/);
    createdAppointmentId = aptRes.body._id;

    const invRes = await request(app)
      .post('/api/billing')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        patientId: createdPatientId,
        items: [
          { description: 'Neurology Consult', category: 'Consultation', quantity: 1, unitPrice: 800 },
          { description: 'CBC Blood Test', category: 'Laboratory', quantity: 1, unitPrice: 400 },
        ],
        paidAmount: 500,
        paymentMethod: 'UPI',
      });
    assert.equal(invRes.status, 201);
    assert.equal(invRes.body.totalAmount, 1200);
    assert.equal(invRes.body.status, 'Partial');
    createdInvoiceId = invRes.body._id;

    const payFullRes = await request(app)
      .put(`/api/billing/${createdInvoiceId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paidAmount: 1200 });
    assert.equal(payFullRes.status, 200);
    assert.equal(payFullRes.body.status, 'Paid');
  });

  it('Analytics endpoints compute aggregations and respect filters & RBAC', async () => {
    const patientForbidden = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${patientToken}`);
    assert.equal(patientForbidden.status, 403);

    const ovRes = await request(app)
      .get('/api/analytics/overview')
      .query({ ageGroup: '31-45', city: 'Pune' })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(ovRes.status, 200);
    assert.equal(ovRes.body.totalPatients, 1);
    assert.equal(ovRes.body.collectedRevenue, 1200);

    const demoRes = await request(app)
      .get('/api/analytics/demographics')
      .set('Authorization', `Bearer ${doctorToken}`);
    assert.equal(demoRes.status, 200);
    assert.ok(Array.isArray(demoRes.body.ageGroups));

    const trendsRes = await request(app)
      .get('/api/analytics/trends')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(trendsRes.status, 200);
    assert.ok(Array.isArray(trendsRes.body.patientTrends));
  });

  it('Admin delete patient cascades and doctor delete is forbidden', async () => {
    const docDel = await request(app)
      .delete(`/api/patients/${createdPatientId}`)
      .set('Authorization', `Bearer ${doctorToken}`);
    assert.equal(docDel.status, 403);

    const adminDel = await request(app)
      .delete(`/api/patients/${createdPatientId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminDel.status, 200);

    const remainingApt = await Appointment.findById(createdAppointmentId);
    const remainingInv = await Invoice.findById(createdInvoiceId);
    assert.equal(remainingApt, null);
    assert.equal(remainingInv, null);
  });
});
