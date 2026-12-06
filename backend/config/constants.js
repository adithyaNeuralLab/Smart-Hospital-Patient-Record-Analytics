const ROLES = ['super_admin', 'admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech', 'patient'];
const STAFF_ROLES = ['super_admin', 'admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech'];

const PERMISSIONS = [
  'patients:read',
  'patients:write',
  'patients:delete',
  'ehr:read',
  'ehr:write',
  'ehr:share',
  'pharmacy:read',
  'pharmacy:write',
  'labs:read',
  'labs:write',
  'inpatient:read',
  'inpatient:write',
  'emergency:read',
  'emergency:write',
  'billing:read',
  'billing:write',
  'billing:refund',
  'staff:manage',
  'analytics:view',
  'reports:build',
  'system:backup',
  'branches:manage',
];

const DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
  'General Medicine',
  'ENT',
  'Gynecology',
  'Oncology',
  'Emergency',
];

const DIAGNOSES = [
  'Hypertension',
  'Diabetes',
  'Fever',
  'Asthma',
  'Migraine',
  'Arthritis',
  'Pneumonia',
  'Gastritis',
  'Anemia',
  'Heart disease',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];
const INSURANCE_TYPES = ['Government', 'Private', 'Self-Pay', 'Corporate'];
const DOCTOR_STATUSES = ['Active', 'On Leave', 'Inactive'];
const ADMISSION_STATUSES = ['Admitted', 'Discharged', 'Transferred'];
const WARD_TYPES = ['General', 'Semi-Private', 'Private', 'ICU', 'NICU', 'Emergency'];
const BED_STATUSES = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];
const LAB_CATEGORIES = ['Blood', 'Biochemistry', 'Imaging', 'Pathology'];
const LAB_STATUSES = ['Normal', 'Abnormal', 'Critical', 'Pending'];
const LAB_WORKFLOW_STATUSES = ['Booked', 'Sample Collected', 'Processing', 'Completed', 'Verified'];
const APPOINTMENT_TYPES = ['Consultation', 'Follow-up', 'Emergency', 'Telehealth', 'Diagnostic'];
const APPOINTMENT_STATUSES = ['Scheduled', 'Confirmed', 'Waitlisted', 'Completed', 'Cancelled'];
const RECURRENCE_PATTERNS = ['None', 'Weekly', 'Biweekly', 'Monthly'];
const INVOICE_STATUSES = ['Pending', 'Partial', 'Paid', 'Overdue', 'Refunded'];
const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Insurance', 'Bank Transfer', 'Gateway'];
const CLAIM_STATUSES = ['None', 'Submitted', 'Under Review', 'Approved', 'Rejected'];
const TRIAGE_LEVELS = ['ESI-1 Resuscitation', 'ESI-2 Emergent', 'ESI-3 Urgent', 'ESI-4 Less Urgent'];
const AMBULANCE_STATUSES = ['Available', 'Dispatched', 'En Route', 'At Scene', 'Returning', 'Maintenance'];
const EHR_DOC_TYPES = ['Clinical Note', 'Scanned Prescription', 'Lab Report', 'Medical Certificate', 'Discharge Summary', 'Imaging Scan'];
const ASSET_CATEGORIES = ['Imaging', 'Life Support', 'Monitoring', 'Surgical', 'Laboratory', 'Consumables'];
const ASSET_STATUSES = ['Operational', 'In Maintenance', 'Out of Service', 'Low Stock'];
const CONSENT_TYPES = ['General Treatment', 'Surgical Authorization', 'Data Sharing', 'Telemedicine', 'AI Research Imaging'];
const LANGUAGES = ['en', 'kn', 'hi'];

module.exports = {
  ROLES,
  STAFF_ROLES,
  PERMISSIONS,
  DEPARTMENTS,
  DIAGNOSES,
  BLOOD_GROUPS,
  GENDERS,
  INSURANCE_TYPES,
  DOCTOR_STATUSES,
  ADMISSION_STATUSES,
  WARD_TYPES,
  BED_STATUSES,
  LAB_CATEGORIES,
  LAB_STATUSES,
  LAB_WORKFLOW_STATUSES,
  APPOINTMENT_TYPES,
  APPOINTMENT_STATUSES,
  RECURRENCE_PATTERNS,
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  CLAIM_STATUSES,
  TRIAGE_LEVELS,
  AMBULANCE_STATUSES,
  EHR_DOC_TYPES,
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  CONSENT_TYPES,
  LANGUAGES,
};
