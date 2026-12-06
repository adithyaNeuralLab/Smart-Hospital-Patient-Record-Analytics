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

const firstNames = [
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Aditya', 'Sneha', 'Rahul', 'Kavya', 'Vikram', 'Neha',
  'Siddharth', 'Ishita', 'Arjun', 'Pooja', 'Karan', 'Riya', 'Dev', 'Shreya', 'Amit', 'Tanvi',
  'Rajesh', 'Sunita', 'Manish', 'Meera', 'Deepak', 'Swati', 'Alok', 'Divya', 'Sanjay', 'Anjali',
  'John', 'Sarah', 'Michael', 'Emily', 'David', 'Jessica', 'James', 'Amanda', 'Robert', 'Jennifer',
];

const lastNames = [
  'Sharma', 'Verma', 'Patel', 'Nair', 'Rao', 'Gupta', 'Singh', 'Deshmukh', 'Chowdhury', 'Joshi',
  'Kulkarni', 'Mehta', 'Reddy', 'Iyer', 'Sen', 'Das', 'Bhat', 'Pillai', 'Malhotra', 'Agarwal',
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
];

const cities = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow'];
const states = ['Maharashtra', 'Delhi', 'Karnataka', 'Telangana', 'Tamil Nadu', 'West Bengal', 'Gujarat', 'Rajasthan', 'Uttar Pradesh'];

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

const medicines = [
  { name: 'Paracetamol', dosage: '500mg', frequency: 'Twice daily' },
  { name: 'Metformin', dosage: '850mg', frequency: 'Once daily' },
  { name: 'Amlodipine', dosage: '5mg', frequency: 'Once daily' },
  { name: 'Atorvastatin', dosage: '10mg', frequency: 'Nightly' },
  { name: 'Omeprazole', dosage: '20mg', frequency: 'Before meals' },
  { name: 'Amoxicillin', dosage: '500mg', frequency: 'Three times daily' },
  { name: 'Ibuprofen', dosage: '400mg', frequency: 'As needed' },
  { name: 'Cetirizine', dosage: '10mg', frequency: 'Once daily' },
  { name: 'Losartan', dosage: '50mg', frequency: 'Once daily' },
  { name: 'Pantoprazole', dosage: '40mg', frequency: 'Before breakfast' },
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
    ]);

    console.log('Seeding System Users (Admin, Doctor & Demo Patient)...');
    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('admin123', salt);
    const doctorPassword = await bcrypt.hash('doctor123', salt);
    const patientPassword = await bcrypt.hash('patient123', salt);

    console.log('Seeding Doctors dataset...');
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
    console.log(`Generating ${TOTAL_PATIENTS} Synthetic Patients...`);
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-01');

    const patients = [];
    for (let i = 1; i <= TOTAL_PATIENTS; i++) {
      const firstName = i === 1 ? 'Aarav' : getRandom(firstNames);
      const lastName = i === 1 ? 'Sharma' : getRandom(lastNames);
      const gender = i % 20 === 0 ? 'Other' : i % 2 === 0 ? 'Male' : 'Female';
      const age = getRandomInt(1, 85);
      const birthYear = 2026 - age;
      const dob = new Date(`${birthYear}-0${getRandomInt(1, 9)}-15`);
      const regDate = getRandomDate(startDate, endDate);
      const city = getRandom(cities);
      const state = getRandom(states);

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
        address: `${getRandomInt(10, 999)}, Healthcare Street, Area ${getRandomInt(1, 50)}`,
        city,
        state,
        emergencyContact: {
          name: `${getRandom(firstNames)} ${lastName}`,
          relation: getRandom(['Spouse', 'Parent', 'Sibling', 'Child']),
          phone: `97${getRandomInt(10000000, 99999999)}`,
        },
        registrationDate: regDate,
        insuranceType: getRandom(INSURANCE_TYPES),
      });
    }

    const BATCH_SIZE = 2500;
    let createdPatients = [];
    for (let i = 0; i < patients.length; i += BATCH_SIZE) {
      const batch = patients.slice(i, i + BATCH_SIZE);
      const inserted = await Patient.insertMany(batch, { ordered: false });
      createdPatients = createdPatients.concat(inserted);
    }

    await User.create([
      {
        name: 'System Admin',
        email: 'admin@smarthospital.com',
        password: adminPassword,
        role: 'admin',
        department: 'Administration',
      },
      {
        name: 'Dr. Sunita Rao',
        email: 'doctor@smarthospital.com',
        password: doctorPassword,
        role: 'doctor',
        department: 'General Medicine',
      },
      {
        name: `${createdPatients[0].firstName} ${createdPatients[0].lastName}`,
        email: 'patient@smarthospital.com',
        password: patientPassword,
        role: 'patient',
        department: 'Outpatient',
        patientId: createdPatients[0]._id,
      },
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
      const hasRecords = i === 0 || i % 10 !== 0;

      if (hasRecords) {
        const visitCount = getRandomInt(1, 3);
        for (let v = 0; v < visitCount; v++) {
          const docObj = getRandom(doctorsSeedList);
          const matchedDoc = createdDoctors.find((d) => d.department === docObj.dept);
          const diag = getRandom(DIAGNOSES);
          const visitDate = getRandomDate(p.registrationDate, endDate);
          const isAdmitted = v === 0 && Math.random() < 0.35;

          medicalRecords.push({
            recordId: `MR-${10000 + mrCounter++}`,
            patientId: p._id,
            visitDate,
            doctorName: docObj.name,
            department: docObj.dept,
            symptoms: ['Fever', 'Fatigue', 'Cough', 'Body Ache', 'Shortness of Breath'].slice(0, getRandomInt(1, 3)),
            diagnosis: diag,
            treatment: `Prescribed standard medication regimen and lifestyle adjustments for ${diag}.`,
            prescription: `${getRandom(medicines).name} ${getRandom(medicines).dosage}`,
            labTests: [getRandom(labTestsList).testName],
            vitalSigns: {
              bloodPressure: `${getRandomInt(110, 140)}/${getRandomInt(70, 90)}`,
              heartRate: getRandomInt(62, 102),
              temperature: parseFloat((98.0 + Math.random() * 2.8).toFixed(1)),
              oxygenSat: getRandomInt(94, 100),
            },
            admissionStatus: isAdmitted ? 'Admitted' : 'Outpatient',
          });

          const testTemplate = getRandom(labTestsList);
          const statusRoll = Math.random();
          const labStatus = statusRoll < 0.65 ? 'Normal' : statusRoll < 0.88 ? 'Abnormal' : 'Critical';

          labResults.push({
            testId: `LAB-${10000 + labCounter++}`,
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

          const rx = getRandom(medicines);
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
            const aptStatusRoll = Math.random();
            const aptStatus =
              aptStatusRoll < 0.35
                ? 'Scheduled'
                : aptStatusRoll < 0.6
                ? 'Confirmed'
                : aptStatusRoll < 0.9
                ? 'Completed'
                : 'Cancelled';

            appointments.push({
              appointmentId: `APT-${10000 + aptCounter++}`,
              patientId: p._id,
              doctorId: matchedDoc?._id,
              doctorName: docObj.name,
              department: docObj.dept,
              appointmentDate: getRandomDate(new Date('2026-09-01'), new Date('2026-12-28')),
              timeSlot: getRandom(timeSlots),
              type: getRandom(APPOINTMENT_TYPES),
              status: aptStatus,
              reason: `Follow-up consultation for ${diag}`,
            });

            const consultFee = matchedDoc?.consultationFee || 600;
            const labFee = getRandomInt(3, 12) * 100;
            const roomFee = isAdmitted ? getRandomInt(2, 6) * 1500 : 0;
            const items = [
              { description: `${docObj.dept} Consultation`, category: 'Consultation', quantity: 1, unitPrice: consultFee },
              { description: `${testTemplate.testName} Diagnostic`, category: 'Laboratory', quantity: 1, unitPrice: labFee },
            ];
            if (roomFee > 0) {
              items.push({ description: 'Inpatient Ward Charges', category: 'Room & Bed', quantity: 1, unitPrice: roomFee });
            }
            const totalAmount = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
            const payRoll = Math.random();
            const paidAmount = payRoll < 0.6 ? totalAmount : payRoll < 0.82 ? Math.round(totalAmount * 0.5) : 0;
            const invStatus = paidAmount >= totalAmount ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';

            invoices.push({
              invoiceId: `INV-${10000 + invCounter++}`,
              patientId: p._id,
              items,
              totalAmount,
              paidAmount,
              status: invStatus,
              paymentMethod: getRandom(PAYMENT_METHODS),
              issuedDate: visitDate,
              dueDate: new Date(visitDate.getTime() + 14 * 24 * 60 * 60 * 1000),
            });
          }

          if (isAdmitted) {
            const stayDays = getRandomInt(2, 15);
            const dischargeDate = new Date(visitDate.getTime() + stayDays * 24 * 60 * 60 * 1000);
            const isCurrentlyAdmitted = dischargeDate > endDate;

            admissions.push({
              admissionId: `ADM-${10000 + admCounter++}`,
              patientId: p._id,
              admissionDate: visitDate,
              dischargeDate: isCurrentlyAdmitted ? null : dischargeDate,
              department: docObj.dept,
              doctorName: docObj.name,
              roomNumber: `Room-${getRandomInt(101, 599)}`,
              reason: `Severe symptoms related to ${diag}`,
              diagnosis: diag,
              status: isCurrentlyAdmitted ? 'Admitted' : 'Discharged',
              lengthOfStay: isCurrentlyAdmitted ? 0 : stayDays,
            });
          }
        }
      }
    }

    console.log('Inserting clinical collections into MongoDB...');
    await Promise.all([
      MedicalRecord.insertMany(medicalRecords, { ordered: false }),
      LabResult.insertMany(labResults, { ordered: false }),
      Admission.insertMany(admissions, { ordered: false }),
      Prescription.insertMany(prescriptions, { ordered: false }),
      Appointment.insertMany(appointments, { ordered: false }),
      Invoice.insertMany(invoices, { ordered: false }),
    ]);

    console.log('----------------------------------------------------');
    console.log('SYNTHETIC DATA SEEDING COMPLETE!');
    console.log(`- Patients:        ${createdPatients.length}`);
    console.log(`- Doctors:         ${createdDoctors.length}`);
    console.log(`- Medical Records: ${medicalRecords.length}`);
    console.log(`- Lab Results:     ${labResults.length}`);
    console.log(`- Admissions:      ${admissions.length}`);
    console.log(`- Prescriptions:   ${prescriptions.length}`);
    console.log(`- Appointments:    ${appointments.length}`);
    console.log(`- Invoices:        ${invoices.length}`);
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
