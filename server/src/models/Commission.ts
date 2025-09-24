import mongoose, { Document, Schema } from 'mongoose'

export interface ICommissionRequest extends Document {
  buyer: mongoose.Types.ObjectId
  artist: mongoose.Types.ObjectId
  title: string
  description: string
  budget: {
    min: number
    max: number
    currency: string
  }
  deadline?: Date
  specifications: {
    medium: string
    dimensions?: {
      width: number
      height: number
      depth?: number
      unit: 'cm' | 'in'
    }
    style?: string
    colors?: string[]
    subjects?: string[]
    additionalRequirements?: string
  }
  referenceImages?: string[]
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined' | 'negotiating' | 'in_progress' | 'completed' | 'cancelled'
  messages: {
    sender: mongoose.Types.ObjectId
    content: string
    timestamp: Date
    attachments?: string[]
  }[]
  proposal?: {
    price: number
    timeline: string
    deliverables: string[]
    terms: string
    proposedAt: Date
  }
  contract?: mongoose.Types.ObjectId
  priority: 'low' | 'medium' | 'high' | 'urgent'
}

const CommissionRequestSchema = new Schema<ICommissionRequest>({
  buyer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  artist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 100,
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000,
  },
  budget: {
    min: {
      type: Number,
      required: true,
      min: 0,
    },
    max: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
  },
  deadline: Date,
  specifications: {
    medium: {
      type: String,
      required: true,
    },
    dimensions: {
      width: Number,
      height: Number,
      depth: Number,
      unit: {
        type: String,
        enum: ['cm', 'in'],
        default: 'cm',
      },
    },
    style: String,
    colors: [String],
    subjects: [String],
    additionalRequirements: {
      type: String,
      maxlength: 1000,
    },
  },
  referenceImages: [String],
  status: {
    type: String,
    enum: ['draft', 'sent', 'viewed', 'accepted', 'declined', 'negotiating', 'in_progress', 'completed', 'cancelled'],
    default: 'draft',
  },
  messages: [{
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    attachments: [String],
  }],
  proposal: {
    price: Number,
    timeline: String,
    deliverables: [String],
    terms: String,
    proposedAt: {
      type: Date,
      default: Date.now,
    },
  },
  contract: {
    type: Schema.Types.ObjectId,
    ref: 'CommissionContract',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
}, {
  timestamps: true,
})

CommissionRequestSchema.index({ artist: 1, status: 1 })
CommissionRequestSchema.index({ buyer: 1, createdAt: -1 })
CommissionRequestSchema.index({ status: 1, deadline: 1 })

export const CommissionRequest = mongoose.model<ICommissionRequest>('CommissionRequest', CommissionRequestSchema)

export interface ICommissionContract extends Document {
  commissionRequest: mongoose.Types.ObjectId
  buyer: mongoose.Types.ObjectId
  artist: mongoose.Types.ObjectId
  terms: {
    price: number
    currency: string
    timeline: string
    revisions: number
    deliverables: string[]
    paymentSchedule: {
      milestone: string
      percentage: number
      dueDate?: Date
      paid: boolean
      paidAt?: Date
    }[]
    copyrightTerms: string
    cancellationPolicy: string
  }
  status: 'draft' | 'sent' | 'signed_buyer' | 'signed_both' | 'active' | 'completed' | 'terminated'
  signatures: {
    buyer: {
      signed: boolean
      signedAt?: Date
      signature?: string
    }
    artist: {
      signed: boolean
      signedAt?: Date
      signature?: string
    }
  }
  milestones: {
    title: string
    description: string
    dueDate: Date
    status: 'pending' | 'in_progress' | 'completed' | 'approved' | 'revision_requested'
    submittedAt?: Date
    approvedAt?: Date
    files?: string[]
    notes?: string
  }[]
}

const CommissionContractSchema = new Schema<ICommissionContract>({
  commissionRequest: {
    type: Schema.Types.ObjectId,
    ref: 'CommissionRequest',
    required: true,
  },
  buyer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  artist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  terms: {
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    timeline: {
      type: String,
      required: true,
    },
    revisions: {
      type: Number,
      default: 2,
    },
    deliverables: [{
      type: String,
      required: true,
    }],
    paymentSchedule: [{
      milestone: {
        type: String,
        required: true,
      },
      percentage: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
      },
      dueDate: Date,
      paid: {
        type: Boolean,
        default: false,
      },
      paidAt: Date,
    }],
    copyrightTerms: {
      type: String,
      required: true,
    },
    cancellationPolicy: {
      type: String,
      required: true,
    },
  },
  status: {
    type: String,
    enum: ['draft', 'sent', 'signed_buyer', 'signed_both', 'active', 'completed', 'terminated'],
    default: 'draft',
  },
  signatures: {
    buyer: {
      signed: {
        type: Boolean,
        default: false,
      },
      signedAt: Date,
      signature: String,
    },
    artist: {
      signed: {
        type: Boolean,
        default: false,
      },
      signedAt: Date,
      signature: String,
    },
  },
  milestones: [{
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'approved', 'revision_requested'],
      default: 'pending',
    },
    submittedAt: Date,
    approvedAt: Date,
    files: [String],
    notes: String,
  }],
}, {
  timestamps: true,
})

CommissionContractSchema.index({ buyer: 1, status: 1 })
CommissionContractSchema.index({ artist: 1, status: 1 })
CommissionContractSchema.index({ status: 1, updatedAt: -1 })

export const CommissionContract = mongoose.model<ICommissionContract>('CommissionContract', CommissionContractSchema)

export interface ITransaction extends Document {
  user: mongoose.Types.ObjectId
  type: 'subscription' | 'boost' | 'super_like' | 'commission_payment' | 'refund'
  amount: number
  currency: string
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded'
  paymentMethod: string
  stripePaymentIntentId?: string
  description: string
  metadata?: any
  relatedEntity?: {
    type: 'subscription' | 'boost' | 'commission' | 'artwork'
    id: mongoose.Types.ObjectId
  }
  failureReason?: string
  refundedAt?: Date
  refundAmount?: number
}

const TransactionSchema = new Schema<ITransaction>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['subscription', 'boost', 'super_like', 'commission_payment', 'refund'],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'USD',
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending',
  },
  paymentMethod: {
    type: String,
    required: true,
  },
  stripePaymentIntentId: String,
  description: {
    type: String,
    required: true,
  },
  metadata: Schema.Types.Mixed,
  relatedEntity: {
    type: {
      type: String,
      enum: ['subscription', 'boost', 'commission', 'artwork'],
    },
    id: Schema.Types.ObjectId,
  },
  failureReason: String,
  refundedAt: Date,
  refundAmount: Number,
}, {
  timestamps: true,
})

TransactionSchema.index({ user: 1, createdAt: -1 })
TransactionSchema.index({ status: 1 })
TransactionSchema.index({ type: 1, status: 1 })

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema)