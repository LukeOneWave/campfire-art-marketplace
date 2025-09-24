import mongoose, { Document, Schema } from 'mongoose'

export interface IMessage extends Document {
  conversation: mongoose.Types.ObjectId
  sender: mongoose.Types.ObjectId
  content: string
  messageType: 'text' | 'image' | 'artwork_link' | 'voice' | 'file'
  isRead: boolean
  sentAt: Date
  readAt?: Date
  replyTo?: mongoose.Types.ObjectId
  reactions?: {
    user: mongoose.Types.ObjectId
    emoji: string
    createdAt: Date
  }[]
  metadata?: {
    fileName?: string
    fileSize?: number
    duration?: number // for voice messages
    dimensions?: { width: number; height: number } // for images
  }
  editedAt?: Date
  deletedAt?: Date
  isDeleted: boolean
}

const MessageSchema = new Schema<IMessage>({
  conversation: {
    type: Schema.Types.ObjectId,
    ref: 'Conversation',
    required: [true, 'Conversation is required'],
  },
  sender: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender is required'],
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [1000, 'Message cannot exceed 1000 characters'],
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'artwork_link', 'voice', 'file'],
    default: 'text',
  },
  isRead: {
    type: Boolean,
    default: false,
  },
  sentAt: {
    type: Date,
    default: Date.now,
  },
  readAt: Date,
  replyTo: {
    type: Schema.Types.ObjectId,
    ref: 'Message',
  },
  reactions: [{
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    emoji: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  metadata: {
    fileName: String,
    fileSize: Number,
    duration: Number,
    dimensions: {
      width: Number,
      height: Number,
    },
  },
  editedAt: Date,
  deletedAt: Date,
  isDeleted: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
})

// Indexes for efficient querying
MessageSchema.index({ conversation: 1, sentAt: -1 })
MessageSchema.index({ sender: 1 })
MessageSchema.index({ isRead: 1 })

export default mongoose.model<IMessage>('Message', MessageSchema)

export interface IConversation extends Document {
  participants: mongoose.Types.ObjectId[]
  artwork: mongoose.Types.ObjectId
  lastMessage?: mongoose.Types.ObjectId
  isActive: boolean
}

const ConversationSchema = new Schema<IConversation>({
  participants: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  artwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
    required: [true, 'Artwork is required'],
  },
  lastMessage: {
    type: Schema.Types.ObjectId,
    ref: 'Message',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
})

// Ensure exactly 2 participants
ConversationSchema.pre('save', function(next) {
  if (this.participants.length !== 2) {
    next(new Error('Conversation must have exactly 2 participants'))
  } else {
    next()
  }
})

ConversationSchema.index({ participants: 1 })
ConversationSchema.index({ artwork: 1 })
ConversationSchema.index({ updatedAt: -1 })

export const Conversation = mongoose.model<IConversation>('Conversation', ConversationSchema)