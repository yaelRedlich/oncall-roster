import { Schema, model, type InferSchemaType } from 'mongoose';
import { ModelName } from '../constants/modelNames';

/** A person on the on-call roster. Team members do not log in. */
const teamMemberSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    isActive: { type: Boolean, required: true, default: true },
    shiftLock: { type: Number, required: true, default: 0, select: false },
  },
  { timestamps: true },
);

// Team members list is sorted by name
teamMemberSchema.index({ name: 1 });

export type TeamMember = InferSchemaType<typeof teamMemberSchema>;

export const TeamMemberModel = model(ModelName.TeamMember, teamMemberSchema);
