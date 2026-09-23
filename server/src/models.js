import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const requiredText = (max = 120) => ({ type: String, required: true, trim: true, maxlength: max });
const reference = (ref) => ({ type: Schema.Types.ObjectId, ref, required: true, index: true });
const options = { timestamps: true, versionKey: false };

const userSchema = new Schema(
  {
    name: requiredText(60),
    surname: requiredText(60),
    email: {
      ...requiredText(150),
      lowercase: true,
      unique: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  options,
);
const tripSchema = new Schema(
  {
    owner: reference('User'),
    title: requiredText(100),
    destination: requiredText(100),
    description: { type: String, trim: true, maxlength: 1500, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    budget: { type: Number, required: true, min: 0, max: 1000000 },
    visibility: { type: String, enum: ['public', 'private'], default: 'private' },
    cover: { type: String, enum: ['lake', 'city', 'mountain'], default: 'lake' },
    stops: {
      type: [{ city: requiredText(100), place: requiredText(120) }],
      validate: {
        validator: (v) => v.length >= 1 && v.length <= 10,
        message: 'Додајте од 1 до 10 станици.',
      },
      required: true,
    },
  },
  options,
);
tripSchema.pre('validate', function () {
  if (this.endDate < this.startDate)
    this.invalidate('endDate', 'Крајниот датум мора да биде по почетниот.');
});
const activitySchema = new Schema(
  {
    trip: reference('Trip'),
    title: requiredText(120),
    date: { type: Date, required: true },
    time: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, required: true },
    category: { type: String, enum: ['visit', 'food', 'transport', 'stay'], required: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  options,
);
const expenseSchema = new Schema(
  {
    trip: reference('Trip'),
    title: requiredText(120),
    amount: { type: Number, min: 0.01, max: 1000000, required: true },
    category: { type: String, enum: ['food', 'transport', 'stay', 'other'], required: true },
  },
  options,
);
const commentSchema = new Schema(
  { trip: reference('Trip'), author: reference('User'), text: requiredText(500) },
  options,
);
export const User = model('User', userSchema);
export const Trip = model('Trip', tripSchema);
export const Activity = model('Activity', activitySchema);
export const Expense = model('Expense', expenseSchema);
export const Comment = model('Comment', commentSchema);
const ratingSchema = new Schema(
  {
    trip: reference('Trip'),
    author: reference('User'),
    value: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  },
  options,
);
ratingSchema.index({ trip: 1, author: 1 }, { unique: true });
export const Rating = model('Rating', ratingSchema);
