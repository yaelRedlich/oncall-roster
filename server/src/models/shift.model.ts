import { Schema, model, type InferSchemaType } from 'mongoose';
import { ModelName } from '../constants/modelNames';

/** An on-call shift. Times are stored in UTC. */
const shiftSchema = new Schema(
  {
    memberId: { type: Schema.Types.ObjectId, ref: ModelName.TeamMember, required: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: ModelName.User, required: true },
  },
  { timestamps: true },
);

// Overlap check and a member's shifts
shiftSchema.index({ memberId: 1, start: 1 });
// Shifts list, "on call now" and time-range queries
shiftSchema.index({ start: 1, end: 1 });

export type Shift = InferSchemaType<typeof shiftSchema>;

export const ShiftModel = model(ModelName.Shift, shiftSchema);
