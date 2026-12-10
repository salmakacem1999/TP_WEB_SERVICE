import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ['user', 'organizer'] },
    organizationName: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
      required: function () {
        return this.role === 'organizer'
      },
      validate: {
        validator: function (value) {
          return this.role === 'organizer' || value == null
        },
        message: "Le nom d'organisation est réservé aux organisateurs",
      },
    },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (doc) => ({
        id: doc._id.toString(),
        firstName: doc.firstName,
        lastName: doc.lastName,
        email: doc.email,
        role: doc.role,
        ...(doc.role === 'organizer' && { organizationName: doc.organizationName }),
      }),
    },
  },
)

export const User = mongoose.model('User', userSchema)