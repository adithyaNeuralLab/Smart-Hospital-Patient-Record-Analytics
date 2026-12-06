const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { SEED_PATIENTS_COUNT } = require('../config/env');
const {
  DEPARTMENTS,
  DIAGNOSES,
  BLOOD_GROUPS,
  INSURANCE_TYPES,
  APPOINTMENT_TYPES,
  PAYMENT_METHODS,
} = require('../config/constants');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const Branch = require('../models/Branch');
const WardBed = require('../models/WardBed');
const Supplier = require('../models/Supplier');
const Medicine = require('../models/Medicine');
const EmergencyCase = require('../models/EmergencyCase');
const Ambulance = require('../models/Ambulance');
const StaffRecord = require('../models/StaffRecord');
const Asset = require('../models/Asset');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');
const Consent = require('../models/Consent');
const EhrDocument = require('../models/EhrDocument');
const Referral = require('../models/Referral');

const firstNames = [
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Aditya', 'Sneha', 'Rahul', 'Kavya', 'Vikram', 'Neha',
  'Siddharth', 'Ishita', 'Arjun', 'Pooja', 'Karan', 'Riya', 'Dev', 'Shreya', 'Amit', 'Tanvi',
  'Rajesh', 'Sunita', 'Manish', 'Meera', 'Deepak', 'Swati', 'Alok', 'Divya', 'Sanjay', 'Anjali',
];

const lastNames = [
  'Sharma', 'Verma', 'Patel', 'Nair', 'Rao', 'Gupta', 'Singh', 'Deshmukh', 'Chowdhury', 'Joshi',
  'Kulkarni', 'Mehta', 'Reddy', 'Iyer', 'Sen', 'Das', 'Bhat', 'Pillai', 'Malhotra', 'Agarwal',
];

const cities = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'];
const states = ['Maharashtra', 'Delhi', 'Karnataka', 'Telangana', 'Tamil Nadu', 'West Bengal', 'Gujarat'];

const doctorsSeedList = [
  { name: 'Dr. Rajesh Sharma', dept: 'Cardiology' },
  { name: 'Dr. Ananya Sen', dept: 'Neurology' },
  { name: 'Dr. Vikram Malhotra', dept: 'Orthopedics' },
  { name: 'Dr. Priya Nair', dept: 'Pediatrics' },
  { name: 'Dr. Amit Patel', dept: 'Dermatology' },
  { name: 'Dr. Sunita Rao', dept: 'General Medicine' },
  { name: 'Dr. Sanjay Gupta', dept: 'ENT' },
  { name: 'Dr. Kavita Deshmukh', dept: 'Gynecology' },
  { name: 'Dr. Ramesh Iyer', dept: 'Oncology' },
  { name: 'Dr. Deepak Joshi', dept: 'Emergency' },
];

const labTestsList = [
  { testName: 'CBC', category: 'Blood', unit: 'g/dL', normalRange: '12-16' },
  { testName: 'Blood Sugar', category: 'Biochemistry', unit: 'mg/dL', normalRange: '70-100' },
  { testName: 'HbA1c', category: 'Biochemistry', unit: '%', normalRange: '4.0-5.6' },
  { testName: 'Lipid Profile', category: 'Biochemistry', unit: 'mg/dL', normalRange: '<200' },
  { testName: 'Liver Function Test', category: 'Biochemistry', unit: 'U/L', normalRange: '7-56' },
  { testName: 'Kidney Function Test', category: 'Biochemistry', unit: 'mg/dL', normalRange: '0.6-1.2' },
  { testName: 'Thyroid Test', category: 'Biochemistry', unit: 'uIU/mL', normalRange: '0.4-4.0' },
  { testName: 'ECG', category: 'Imaging', unit: 'BPM', normalRange: '60-100' },
  { testName: 'X-Ray', category: 'Imaging', unit: '-', normalRange: 'Clear' },
  { testName: 'MRI', category: 'Imaging', unit: '-', normalRange: 'Normal structure' },
];

const medicinesCatalog = [
  { name: 'Paracetamol', genericName: 'Acetaminophen', category: 'Tablet', dosage: '500mg', frequency: 'Twice daily', price: 25, stock: 450, reorder: 50 },
  { name: 'Metformin', genericName: 'Metformin HCl', category: 'Tablet', dosage: '850mg', frequency: 'Once daily', price: 45, stock: 320, reorder: 40 },
  { name: 'Amlodipine', genericName: 'Amlodipine Besylate', category: 'Tablet', dosage: '5mg', frequency: 'Once daily', price: 60, stock: 280, reorder: 40 },
  { name: 'Atorvastatin', genericName: 'Atorvastatin Calcium', category: 'Tablet', dosage: '10mg', frequency: 'Nightly', price: 95, stock: 210, reorder: 35 },
  { name: 'Omeprazole', genericName: 'Omeprazole', category: 'Capsule', dosage: '20mg', frequency: 'Before meals', price: 55, stock: 18, reorder: 30 },
  { name: 'Amoxicillin', genericName: 'Amoxicillin Trihydrate', category: 'Capsule', dosage: '500mg', frequency: 'Three times daily', price: 110, stock: 160, reorder: 40 },
  { name: 'Ibuprofen', genericName: 'Ibuprofen', category: 'Tablet', dosage: '400mg', frequency: 'As needed', price: 30, stock: 15, reorder: 40 },
  { name: 'Losartan', genericName: 'Losartan Potassium', category: 'Tablet', dosage: '50mg', frequency: 'Once daily', price: 75, stock: 190, reorder: 30 },
];

const timeSlots = ['09:00 AM', '10:30 AM', '11:45 AM', '02:00 PM', '03:30 PM', '05:00 PM'];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const seedData = async () => {
  try {
    await connectDB();

    console.log('Clearing existing database collections...');
    await Promise.all([
      User.deleteMany(),
      Patient.deleteMany(),
      Doctor.deleteMany(),
      MedicalRecord.deleteMany(),
      LabResult.deleteMany(),
      Admission.deleteMany(),
      Prescription.deleteMany(),
      Appointment.deleteMany(),
      Invoice.deleteMany(),
      Branch.deleteMany(),
      WardBed.deleteMany(),
      Supplier.deleteMany(),
      Medicine.deleteMany(),
      EmergencyCase.deleteMany(),
      Ambulance.deleteMany(),
      StaffRecord.deleteMany(),
      Asset.deleteMany(),
      Notification.deleteMany(),
      Feedback.deleteMany(),
      Consent.deleteMany(),
      EhrDocument.deleteMany(),
      Referral.deleteMany(),
    ]);

    const branches = await Branch.insertMany([
      {
        branchCode: 'BRN-10001',
        name: 'Smart Hospital — Bengaluru Central (HQ)',
        city: 'Bengaluru',
        state: 'Karnataka',
        phone: '080-4000-1000',
        totalBeds: 120,
        icuBeds: 24,
        isHeadquarters: true,
      },
      {
        branchCode: 'BRN-10002',
        name: 'Smart Hospital — Mumbai West',
        city: 'Mumbai',
        state: 'Maharashtra',
        phone: '022-4000-2000',
        totalBeds: 90,
        icuBeds: 16,
        isHeadquarters: false,
      },
    ]);

    const doctorsToInsert = doctorsSeedList.map((doc, idx) => {
      const nameParts = doc.name.replace('Dr. ', '').split(' ');
      const fName = nameParts[0] || 'Doctor';
      const lName = nameParts.slice(1).join(' ') || 'Specialist';
      return {
        doctorId: `DOC-${10001 + idx}`,
        firstName: fName,
        lastName: lName,
        email: `${fName.toLowerCase()}.${lName.toLowerCase()}@smarthospital.com`,
        phone: `98200${10000 + idx}`,
        department: doc.dept,
        specialization: `${doc.dept} Specialist`,
        qualification: 'MBBS, MD',
        experienceYears: 5 + ((idx * 2) % 15),
        consultationFee: 500 + idx * 100,
        roomNumber: `Cabin-${101 + idx}`,
        status: idx === 3 ? 'On Leave' : 'Active',
      };
    });
    const createdDoctors = await Doctor.insertMany(doctorsToInsert);

    const TOTAL_PATIENTS = SEED_PATIENTS_COUNT;
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-01');

    const patients = [];
    for (let i = 1; i <= TOTAL_PATIENTS; i++) {
      const firstName = i === 1 ? 'Aarav' : getRandom(firstNames);
      const lastName = i === 1 ? 'Sharma' : getRandom(lastNames);
      const gender = i % 20 === 0 ? 'Other' : i % 2 === 0 ? 'Male' : 'Female';
      const age = getRandomInt(1, 85);
      const dob = new Date(`${2026 - age}-0${getRandomInt(1, 9)}-15`);

      patients.push({
        patientId: `PAT-${10000 + i}`,
        firstName,
        lastName,
        age,
        gender,
        dateOfBirth: dob,
        bloodGroup: getRandom(BLOOD_GROUPS),
        phone: `98${getRandomInt(10000000, 99999999)}`,
        email: i === 1 ? 'patient@smarthospital.com' : `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
        address: `${getRandomInt(10, 999)}, Healthcare Street`,
        city: getRandom(cities),
        state: getRandom(states),
        allergies: i % 5 === 0 ? ['Penicillin'] : [],
        chronicConditions: i % 4 === 0 ? ['Hypertension'] : [],
        branchId: branches[i % 2]._id,
        emergencyContact: {
          name: `${getRandom(firstNames)} ${lastName}`,
          relation: getRandom(['Spouse', 'Parent', 'Sibling']),
          phone: `97${getRandomInt(10000000, 99999999)}`,
        },
        registrationDate: getRandomDate(startDate, endDate),
        insuranceType: getRandom(INSURANCE_TYPES),
      });
    }

    const createdPatients = await Patient.insertMany(patients, { ordered: false });

    const salt = await bcrypt.genSalt(10);
    await User.create([
      {
        name: 'Super Admin',
        email: 'superadmin@smarthospital.com',
        password: await bcrypt.hash('superadmin123', salt),
        role: 'super_admin',
        department: 'Central Administration',
        branchId: branches[0]._id,
      },
      {
        name: 'System Admin',
        email: 'admin@smarthospital.com',
        password: await bcrypt.hash('admin123', salt),
        role: 'admin',
        department: 'Administration',
        branchId: branches[0]._id,
      },
      {
        name: 'Dr. Sunita Rao',
        email: 'doctor@smarthospital.com',
        password: await bcrypt.hash('doctor123', salt),
        role: 'doctor',
        department: 'General Medicine',
        branchId: branches[0]._id,
      },
      {
        name: `${createdPatients[0].firstName} ${createdPatients[0].lastName}`,
        email: 'patient@smarthospital.com',
        password: await bcrypt.hash('patient123', salt),
        role: 'patient',
        department: 'Outpatient',
        patientId: createdPatients[0]._id,
        branchId: branches[0]._id,
      },
    ]);

    const suppliers = await Supplier.insertMany([
      { supplierCode: 'SUP-10001', name: 'MedCore Pharma Distributors', contactPerson: 'R. Hegde', phone: '9845011223', email: 'orders@medcore.in', gstin: '29AABCM1234F1Z5' },
      { supplierCode: 'SUP-10002', name: 'Apex BioHealth Supplies', contactPerson: 'S. Kulkarni', phone: '9820122334', email: 'supply@apexbio.in', gstin: '27AABCA5678G1Z2' },
    ]);

    await Medicine.insertMany(
      medicinesCatalog.map((m, idx) => ({
        medicineCode: `MED-${10001 + idx}`,
        name: m.name,
        genericName: m.genericName,
        category: m.category,
        batchNumber: `BCH-2026-${10 + idx}`,
        expiryDate: idx === 4 ? new Date(Date.now() + 18 * 86400000) : new Date('2027-11-30'),
        stockQuantity: m.stock,
        reorderLevel: m.reorder,
        unitPrice: m.price,
        supplierId: suppliers[idx % 2]._id,
        branchId: branches[0]._id,
      }))
    );

    const wardBeds = [];
    for (let b = 1; b <= 16; b++) {
      const isIcu = b > 12;
      wardBeds.push({
        bedNumber: isIcu ? `ICU-${b - 12}` : `GEN-${100 + b}`,
        wardName: isIcu ? 'Intensive Care Unit' : b <= 8 ? 'General Ward A' : 'Semi-Private Wing B',
        wardType: isIcu ? 'ICU' : b <= 8 ? 'General' : 'Semi-Private',
        department: isIcu ? 'Emergency' : 'General Medicine',
        floor: isIcu ? '3rd Floor' : '1st Floor',
        dailyRate: isIcu ? 5500 : b <= 8 ? 1200 : 2500,
        hasVentilator: isIcu,
        hasCardiacMonitor: isIcu,
        status: 'Available',
        branchId: branches[0]._id,
      });
    }
    const createdBeds = await WardBed.insertMany(wardBeds);

    const ambulances = await Ambulance.insertMany([
      { vehicleNumber: 'KA-01-EM-1081', driverName: 'Mahesh K.', driverPhone: '9900112233', paramedicName: 'Nurse Kavitha', type: 'ALS (ICU)', status: 'Available', currentLocation: 'HQ Emergency Bay 1' },
      { vehicleNumber: 'KA-01-EM-1082', driverName: 'Suresh B.', driverPhone: '9900223344', paramedicName: 'EMT Ravi', type: 'Cardiac', status: 'En Route', currentLocation: 'MG Road Corridor', etaMinutes: 7 },
    ]);

    await EmergencyCase.insertMany([
      {
        caseId: 'EMG-10001',
        patientId: createdPatients[1]._id,
        patientName: `${createdPatients[1].firstName} ${createdPatients[1].lastName}`,
        age: createdPatients[1].age,
        gender: createdPatients[1].gender,
        triageLevel: 'ESI-1 Resuscitation',
        chiefComplaint: 'Acute chest tightness & dyspnea',
        vitals: { bloodPressure: '165/102', heartRate: 118, temperature: 99.2, oxygenSat: 89 },
        assignedDoctor: 'Dr. Deepak Joshi',
        ambulanceId: ambulances[1]._id,
        status: 'In Treatment',
        contactNotified: true,
      },
      {
        caseId: 'EMG-10002',
        patientName: 'Walk-in Trauma Patient',
        age: 34,
        gender: 'Male',
        triageLevel: 'ESI-3 Urgent',
        chiefComplaint: 'Right forearm laceration',
        vitals: { bloodPressure: '124/82', heartRate: 86, temperature: 98.6, oxygenSat: 98 },
        assignedDoctor: 'Dr. Vikram Malhotra',
        status: 'Triage',
      },
    ]);

    await StaffRecord.insertMany([
      { staffId: 'STF-10001', name: 'Dr. Sunita Rao', role: 'Doctor', department: 'General Medicine', email: 'doctor@smarthospital.com', phone: '9820010005', shift: 'Morning (08:00-16:00)', status: 'On Duty', performanceScore: 96 },
      { staffId: 'STF-10002', name: 'Sister Anitha Gowda', role: 'Nurse', department: 'ICU / Emergency', email: 'anitha.nurse@smarthospital.com', phone: '9845099881', shift: 'Morning (08:00-16:00)', status: 'On Duty', performanceScore: 95 },
      { staffId: 'STF-10003', name: 'Raghavendra M.', role: 'Technician', department: 'Laboratory', email: 'raghav.lab@smarthospital.com', phone: '9845099882', shift: 'Morning (08:00-16:00)', status: 'On Duty', performanceScore: 93 },
      { staffId: 'STF-10004', name: 'Meenakshi S.', role: 'Pharmacist', department: 'Pharmacy', email: 'pharma@smarthospital.com', phone: '9845099883', shift: 'Evening (16:00-00:00)', status: 'On Duty', performanceScore: 94 },
    ]);

    await Asset.insertMany([
      { assetCode: 'AST-10001', name: 'Siemens 1.5T MRI Scanner', category: 'Imaging', department: 'Radiology', serialNumber: 'SMN-9921', vendorName: 'Siemens Healthineers', quantity: 1, procurementCost: 8500000, nextMaintenanceDate: new Date('2027-02-15'), status: 'Operational' },
      { assetCode: 'AST-10002', name: 'Drager Evita ICU Ventilator', category: 'Life Support', department: 'ICU', serialNumber: 'DRG-4410', vendorName: 'Drager Medical', quantity: 6, procurementCost: 1800000, nextMaintenanceDate: new Date('2027-01-10'), status: 'Operational' },
      { assetCode: 'AST-10003', name: 'Surgical N95 & Sterile Gloves Pack', category: 'Consumables', department: 'Emergency', vendorName: 'MedCore Supplies', quantity: 12, minThreshold: 20, procurementCost: 14000, status: 'Low Stock' },
    ]);

    const medicalRecords = [];
    const labResults = [];
    const admissions = [];
    const prescriptions = [];
    const appointments = [];
    const invoices = [];

    let mrCounter = 1;
    let labCounter = 1;
    let admCounter = 1;
    let rxCounter = 1;
    let aptCounter = 1;
    let invCounter = 1;

    for (let i = 0; i < createdPatients.length; i++) {
      const p = createdPatients[i];
      if (i === 0 || i % 10 !== 0) {
        const visitCount = getRandomInt(1, 3);
        for (let v = 0; v < visitCount; v++) {
          const docObj = getRandom(doctorsSeedList);
          const matchedDoc = createdDoctors.find((d) => d.department === docObj.dept);
          const diag = getRandom(DIAGNOSES);
          const visitDate = getRandomDate(p.registrationDate, endDate);
          const isAdmitted = v === 0 && Math.random() < 0.3;

          medicalRecords.push({
            recordId: `MR-${10000 + mrCounter++}`,
            patientId: p._id,
            visitDate,
            doctorName: docObj.name,
            department: docObj.dept,
            symptoms: ['Fever', 'Fatigue', 'Cough'].slice(0, getRandomInt(1, 3)),
            diagnosis: diag,
            treatment: `Prescribed standard regimen for ${diag}.`,
            prescription: `${getRandom(medicinesCatalog).name} 500mg`,
            labTests: [getRandom(labTestsList).testName],
            vitalSigns: {
              bloodPressure: `${getRandomInt(110, 140)}/${getRandomInt(70, 90)}`,
              heartRate: getRandomInt(64, 102),
              temperature: parseFloat((98.0 + Math.random() * 2.5).toFixed(1)),
              oxygenSat: getRandomInt(94, 100),
            },
            admissionStatus: isAdmitted ? 'Admitted' : 'Outpatient',
          });

          const testTemplate = getRandom(labTestsList);
          const statusRoll = Math.random();
          const labStatus = statusRoll < 0.65 ? 'Normal' : statusRoll < 0.88 ? 'Abnormal' : 'Critical';
          const tId = `LAB-${10000 + labCounter++}`;
          labResults.push({
            testId: tId,
            barcode: `SMP-${10000 + labCounter}`,
            sampleType: testTemplate.category === 'Blood' ? 'Whole Blood' : 'Serum / Imaging',
            workflowStatus: 'Verified',
            patientId: p._id,
            testDate: visitDate,
            testName: testTemplate.testName,
            category: testTemplate.category,
            result: labStatus === 'Normal' ? `Normal (${testTemplate.normalRange})` : 'Elevated / Abnormal',
            normalRange: testTemplate.normalRange,
            unit: testTemplate.unit,
            status: labStatus,
            doctorName: docObj.name,
          });

          const rx = getRandom(medicinesCatalog);
          prescriptions.push({
            prescriptionId: `RX-${10000 + rxCounter++}`,
            patientId: p._id,
            doctorName: docObj.name,
            medicineName: rx.name,
            dosage: rx.dosage,
            frequency: rx.frequency,
            duration: `${getRandomInt(3, 14)} days`,
            prescribedDate: visitDate,
          });

          if (v === 0) {
            const aptId = `APT-${10000 + aptCounter++}`;
            const aptType = i % 4 === 0 ? 'Telehealth' : getRandom(APPOINTMENT_TYPES);
            appointments.push({
              appointmentId: aptId,
              patientId: p._id,
              doctorId: matchedDoc?._id,
              doctorName: docObj.name,
              department: docObj.dept,
              appointmentDate: getRandomDate(new Date('2026-10-01'), new Date('2026-12-28')),
              timeSlot: getRandom(timeSlots),
              type: aptType,
              status: getRandom(['Scheduled', 'Confirmed', 'Completed']),
              queueToken: `TKN-${String((i % 15) + 1).padStart(3, '0')}`,
              estimatedWaitMinutes: ((i % 5) + 1) * 10,
              telemedicineRoomId: aptType === 'Telehealth' ? `telemed-${aptId.toLowerCase()}` : '',
              reason: `Follow-up consultation for ${diag}`,
            });

            const items = [
              { description: `${docObj.dept} Consultation`, category: 'Consultation', quantity: 1, unitPrice: matchedDoc?.consultationFee || 600 },
              { description: `${testTemplate.testName} Diagnostic`, category: 'Laboratory', quantity: 1, unitPrice: 500 },
            ];
            const totalAmount = items.reduce((s, it) => s + it.unitPrice, 0);
            const paidAmount = Math.random() < 0.65 ? totalAmount : Math.round(totalAmount * 0.5);
            invoices.push({
              invoiceId: `INV-${10000 + invCounter++}`,
              patientId: p._id,
              items,
              subtotal: totalAmount,
              gstRate: 0,
              gstAmount: 0,
              totalAmount,
              paidAmount,
              status: paidAmount >= totalAmount ? 'Paid' : 'Partial',
              paymentMethod: getRandom(PAYMENT_METHODS),
              issuedDate: visitDate,
            });
          }

          if (isAdmitted) {
            const stayDays = getRandomInt(2, 12);
            const dischargeDate = new Date(visitDate.getTime() + stayDays * 86400000);
            const isCurrentlyAdmitted = dischargeDate > endDate;
            admissions.push({
              admissionId: `ADM-${10000 + admCounter++}`,
              patientId: p._id,
              wardType: isCurrentlyAdmitted && admCounter % 2 === 0 ? 'ICU' : 'General',
              admissionDate: visitDate,
              dischargeDate: isCurrentlyAdmitted ? null : dischargeDate,
              department: docObj.dept,
              doctorName: docObj.name,
              roomNumber: `Room-${getRandomInt(101, 499)}`,
              diagnosis: diag,
              status: isCurrentlyAdmitted ? 'Admitted' : 'Discharged',
              lengthOfStay: isCurrentlyAdmitted ? 0 : stayDays,
            });
          }
        }
      }
    }

    await Promise.all([
      MedicalRecord.insertMany(medicalRecords, { ordered: false }),
      LabResult.insertMany(labResults, { ordered: false }),
      Admission.insertMany(admissions, { ordered: false }),
      Prescription.insertMany(prescriptions, { ordered: false }),
      Appointment.insertMany(appointments, { ordered: false }),
      Invoice.insertMany(invoices, { ordered: false }),
    ]);

    // Assign first 2 available beds to sample active admissions
    const activeAdms = await Admission.find({ status: 'Admitted' }).limit(3);
    for (let idx = 0; idx < activeAdms.length && idx < createdBeds.length; idx++) {
      createdBeds[idx].status = 'Occupied';
      createdBeds[idx].currentPatientId = activeAdms[idx].patientId;
      createdBeds[idx].currentAdmissionId = activeAdms[idx]._id;
      await createdBeds[idx].save();
      activeAdms[idx].bedId = createdBeds[idx]._id;
      activeAdms[idx].roomNumber = createdBeds[idx].bedNumber;
      await activeAdms[idx].save();
    }

    await EhrDocument.insertMany([
      {
        documentId: 'EHR-10001',
        patientId: createdPatients[0]._id,
        docType: 'Discharge Summary',
        title: 'Annual Preventive Health & Cardiac Screening Summary',
        summary: 'Patient stable, normal ECG and blood chemistry. Advised regular walking and hydration.',
        doctorName: 'Dr. Sunita Rao',
        department: 'General Medicine',
        fileName: 'cardiac-screening-2026.txt',
      },
    ]);

    await Consent.insertMany([
      {
        consentId: 'CNS-10001',
        patientId: createdPatients[0]._id,
        consentType: 'General Treatment',
        title: 'Standard Clinical Care & Telemedicine Authorization',
        granted: true,
        signedByName: `${createdPatients[0].firstName} ${createdPatients[0].lastName}`,
        authorizedHospitals: ['Smart Hospital — Mumbai West'],
      },
    ]);

    await Feedback.insertMany([
      {
        ticketId: 'FBK-10001',
        patientId: createdPatients[0]._id,
        patientName: `${createdPatients[0].firstName} ${createdPatients[0].lastName}`,
        category: 'Doctor Review',
        doctorName: 'Dr. Sunita Rao',
        department: 'General Medicine',
        rating: 5,
        comments: 'Very thorough consultation and fast digital lab report delivery.',
        status: 'Resolved',
      },
    ]);

    await Notification.insertMany([
      {
        title: 'Smart Hospital HIMS v3.0 Live',
        message: 'AI Clinical Decision Support, Pharmacy Inventory, LIMS Barcodes, Telemedicine & Live Socket.IO updates are active.',
        type: 'Announcement',
        targetRole: 'all',
        priority: 'Normal',
      },
    ]);

    await Referral.insertMany([
      {
        referralId: 'REF-10001',
        patientId: createdPatients[0]._id,
        fromBranchId: branches[0]._id,
        toBranchId: branches[1]._id,
        toHospitalName: branches[1].name,
        department: 'Cardiology',
        reason: 'Elective follow-up cardiac echo near residence',
        referredBy: 'Dr. Sunita Rao',
        status: 'Accepted',
      },
    ]);

    console.log('----------------------------------------------------');
    console.log('ENTERPRISE HIMS SEEDING COMPLETE!');
    console.log(`- Patients: ${createdPatients.length}, Branches: ${branches.length}, WardBeds: ${createdBeds.length}`);
    console.log(`- Medical Records: ${medicalRecords.length}, Labs: ${labResults.length}, Appointments: ${appointments.length}`);
    console.log('----------------------------------------------------');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
