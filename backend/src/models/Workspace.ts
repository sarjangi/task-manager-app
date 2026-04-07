import mongoose, { Document, Schema } from 'mongoose';

export interface IWorkspace extends Document {
  name: string;
  description: string;
  owner_id: mongoose.Types.ObjectId;
  member_ids: mongoose.Types.ObjectId[];
  created_at: Date;
  updated_at: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    owner_id: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    member_ids: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  }
);

// Ensure owner is in members
workspaceSchema.pre('save', function (next) {
  if (!this.member_ids.includes(this.owner_id)) {
    this.member_ids.push(this.owner_id);
  }
  next();
});

// Performance indexes for common query patterns
workspaceSchema.index({ member_ids: 1 }); // Find workspaces user belongs to
workspaceSchema.index({ owner_id: 1 }); // Find workspaces user owns

export const Workspace = mongoose.model<IWorkspace>('Workspace', workspaceSchema);
