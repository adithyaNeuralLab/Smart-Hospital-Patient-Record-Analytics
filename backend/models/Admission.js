const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema(
  {
    admissionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    admissionDate: {
      type: Date,
      required: true,
      index: true,
    },
    dischargeDate: {
      type: Date,
    },
    department: {
      type: String,
      required: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: '',
    },
    diagnosis: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Admitted', 'Discharged', 'Transferred'],
      default: 'Admitted',
      index: true,
    },
    lengthOfStay: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to calculate lengthOfStay if dischargeDate is present
admissionSchema.pre('save', function (next) {
  if (this.admissionDate && this.dischargeDate) {
    const diffTime = Math.abs(new Date(this.dischargeDate) - new Date(this.admissionDate));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    this.lengthOfStay = diffDays > 0 ? diffDays : 1;
  } else {
    this.lengthOfStay = 0;
  }
  next();
});

admissionSchema.index({ department: 1, status: 1 });
admissionSchema.index({ admissionDate: -1, status: 1 });

module.exports = mongoose.model('Admission', admissionSchema);
