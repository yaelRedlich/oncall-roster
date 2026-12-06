import { Schema, model, type InferSchemaType } from 'mongoose';
import { ModelName } from '../constants/modelNames';
import { USER_ROLES, UserRole } from '../constants/roles';

/** A person who logs in to the system. Not the same as a team member on the roster. */
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true, default: UserRole.Viewer },
  },
  { timestamps: true },
);

export type User = InferSchemaType<typeof userSchema>;

export const UserModel = model(ModelName.User, userSchema);
