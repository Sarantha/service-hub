const mongoose = require('mongoose');
const { BODY_WASH } = require('../utils/serviceTypes');
const { VEHICLE_REG_REGEX, VEHICLE_REG_MESSAGE } = require('../utils/vehicleReg');

const checklistSchema = new mongoose.Schema({
  task: { type: String, required: true, trim: true },
  isDone: { type: Boolean, default: false }
});

const partAllocationSchema = new mongoose.Schema({
  partId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
  partName: { type: String, required: true },
  quantity: { type: Number, default: 1 },
  unitPriceAtAllocation: { type: Number, required: true } // Frozen at allocation time
});

const laborChargeSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true }, // e.g., 'Labour — Full service (2h)'
  cost: { type: Number, required: true }
});

// Loose items physically in the vehicle at intake (spare wheel, jack, mats,
// etc.) — recorded so the workshop is accountable for returning everything
// the customer handed over, mirroring the paper Job Card's "Vehicle
// Inventory" section.
const vehicleInventorySchema = new mongoose.Schema({
  wheelBrace:        { type: Boolean, default: false },
  spareWheel:        { type: Boolean, default: false },
  jack:               { type: Boolean, default: false },
  jackLever:          { type: Boolean, default: false },
  towingPin:          { type: Boolean, default: false },
  airPump:            { type: Boolean, default: false },
  tireSealant:        { type: Boolean, default: false },
  rubberCarpets:      { type: Boolean, default: false },
  fabricCarpets:      { type: Boolean, default: false },
  additionalCarpets:  { type: Boolean, default: false },
  carpetCount:        { type: Number, min: 0, default: null }, // null = not recorded
  others:             { type: String, trim: true, default: '' }
}, { _id: false });

// One marked point of pre-existing damage on the intake diagram. Coordinates
// are percentages (0-100) of the diagram view's own bounding box, not pixels
// — keeps markers correctly positioned regardless of screen size.
// view '3d' markers come from the rotatable 3D damage map: x/y/z is the point
// on the car's surface in car-local metres (+x front, +y up, +z right) and
// nx/ny/nz the surface normal there; zone is the human-readable panel name.
// The 2D views (side/top/front/rear) are kept so older job cards still load.
const is3dMarker = function () { return this.view === '3d'; };
const damageMarkerSchema = new mongoose.Schema({
  view: { type: String, enum: ['side', 'top', 'front', 'rear', '3d'], required: true },
  xPct: { type: Number, required: function () { return this.view !== '3d'; }, min: 0, max: 100 },
  yPct: { type: Number, required: function () { return this.view !== '3d'; }, min: 0, max: 100 },
  x: { type: Number, required: is3dMarker, min: -5, max: 5 },
  y: { type: Number, required: is3dMarker, min: -5, max: 5 },
  z: { type: Number, required: is3dMarker, min: -5, max: 5 },
  nx: { type: Number, min: -1, max: 1, default: 0 },
  ny: { type: Number, min: -1, max: 1, default: 1 },
  nz: { type: Number, min: -1, max: 1, default: 0 },
  zone: { type: String, trim: true, maxlength: 80, default: '' },
  note: { type: String, trim: true, default: '' }
});

const jobCardSchema = new mongoose.Schema({
  jobCardNumber: { 
    type: String, 
    unique: true 
  }, // Auto-incremented sequence (e.g. 'JC-1001')
  branchId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Branch', 
    required: true 
  },
  vehicleRegNo: { 
    type: String, 
    required: true, 
    uppercase: true, 
    trim: true,
    match: [VEHICLE_REG_REGEX, VEHICLE_REG_MESSAGE]
  },
  customerPhone: { 
    type: String, 
    required: true, 
    trim: true,
    match: [/^0\d{9}$/, 'Phone number must be exactly 10 numeric digits and start with 0. Example: 0771234567']
  },
  serviceAdvisorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  assignedTechnicianId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  priority: { 
    type: String, 
    enum: ['Normal', 'Urgent'], 
    default: 'Normal' 
  },
  status: { 
    type: String, 
    enum: ['Open', 'In Progress', 'Awaiting Parts', 'Completed', 'Delivered'], 
    default: 'Open' 
  },
  currentStage: { 
    type: Number, 
    enum: [1, 2, 3, 4, 5], 
    default: 1 
  },
  serviceType: {
    type: String,
    required: true,
    trim: true
  },
  odometerReading: {
    type: Number,
    // A body wash isn't a mechanical service, so the reading is optional there.
    required: function () { return this.serviceType !== BODY_WASH; },
    min: 0,
    default: null
  }, // Mileage entered at intake — frozen per service record for the vehicle's history timeline
  nextServiceMileage: {
    type: Number,
    min: 0,
    default: null
  }, // Odometer reading (km) the next service is due at — printed on the invoice
  customerReportedIssues: { 
    type: String, 
    trim: true 
  },
  conditionPhotos: [{
    type: String
  }],
  vehicleInventory: { type: vehicleInventorySchema, default: () => ({}) },
  warningIndicators: { type: String, trim: true, default: '' },
  damageMarkers: [damageMarkerSchema],
  checklist: [checklistSchema],
  partsAllocated: [partAllocationSchema],
  laborCharges: [laborChargeSchema],
  customerApprovalStatus: { 
    type: String, 
    enum: ['Pending Approval', 'Approved', 'Rejected'], 
    default: 'Pending Approval' 
  },
  estimatedCost: { 
    type: Number, 
    default: 0 
  },
  openedAt: { 
    type: Date, 
    default: Date.now 
  },
  inProgressAt: { 
    type: Date 
  },
  completedAt: { 
    type: Date 
  },
  deliveredAt: { 
    type: Date 
  },
  isDeleted: { 
    type: Boolean, 
    default: false 
  } // Guardrail #5 (Soft deletes only)
}, { timestamps: true });

// Pre-save hook to automatically generate sequential jobCardNumbers
jobCardSchema.pre('save', async function () {
  if (this.jobCardNumber) {
    return;
  }
  
  try {
    const lastJobCard = await mongoose.model('JobCard')
      .findOne({}, { jobCardNumber: 1 })
      .sort({ createdAt: -1 });

    let nextNumber = 1001; // Start numbering from 1001
    
    if (lastJobCard && lastJobCard.jobCardNumber) {
      const match = lastJobCard.jobCardNumber.match(/\d+/);
      if (match) {
        nextNumber = parseInt(match[0], 10) + 1;
      }
    }
    
    this.jobCardNumber = `JC-${nextNumber}`;
  } catch (error) {
    throw error;
  }
});

module.exports = mongoose.model('JobCard', jobCardSchema);
