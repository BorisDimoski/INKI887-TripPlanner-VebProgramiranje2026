import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const requiredText = (max = 120) => ({ type: String, required: true, trim: true, maxlength: max });
// Врските меѓу колекциите користат задолжителен индексиран ObjectId.
const reference = (ref) => ({ type: Schema.Types.ObjectId, ref, required: true, index: true });
const options = { timestamps: true, versionKey: false };
// Со timestamps секој модел добива createdAt и updatedAt; тие се користат за датумот на создавање и последната измена.
// Сликите се читаат посебно за списоците со корисници и патувања да останат мали.
const userSchema = new Schema(
  {
    name: requiredText(60),
    surname: requiredText(60),
    hasAvatar: { type: Boolean, default: false },
    avatar: { type: Buffer, select: false },
    email: {
      ...requiredText(150),
      lowercase: true,
      unique: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: { type: String, required: true, select: false },
    // Во базата се чува само хешот на последниот линк. Истекувањето се проверува при промена на лозинката.
    resetTokenHash: { type: String, select: false, index: true, sparse: true },
    resetExpiresAt: { type: Date, select: false },
    sessionVersion: { type: Number, default: 0, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  options,
);
// Станиците се подредени во самиот план, додека сопственикот е врска до корисник.
const tripSchema = new Schema(
  {
    owner: reference('User'),
    photos: { type: [{ data: Buffer }], select: false, default: undefined },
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
// Активноста го поврзува распоредот со конкретен ден и час.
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
// Секој трошок се заведува во евра и припаѓа на едно патување.
const expenseSchema = new Schema(
  {
    trip: reference('Trip'),
    title: requiredText(120),
    amount: { type: Number, min: 0.01, max: 1000000, required: true },
    category: { type: String, enum: ['food', 'transport', 'stay', 'other'], required: true },
  },
  options,
);
// Авторот и патувањето се чуваат заедно со текстот на коментарот.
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
// Единствениот составен индекс спречува двојна оценка од ист автор.
ratingSchema.index({ trip: 1, author: 1 }, { unique: true });
export const Rating = model('Rating', ratingSchema);
