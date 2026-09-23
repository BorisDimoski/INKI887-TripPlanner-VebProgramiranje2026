import { User, Trip, Comment, Rating } from '../models.js';
import { removeTrip } from './trips.js';
import { fail } from '../validation.js';
export async function users(req, res) {
  res.json(await User.find().sort({ createdAt: -1 }));
}
export async function updateUser(req, res) {
  if (req.params.id === String(req.user._id) && req.body.role !== 'admin')
    throw fail(400, 'Не можете да ја отстраните сопствената администраторска улога.');
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!user) throw fail(404, 'Корисникот не е пронајден.');
  res.json(user);
}
export async function deleteUser(req, res) {
  if (req.params.id === String(req.user._id))
    throw fail(400, 'Не можете да ја избришете сопствената администраторска сметка.');
  const user = await User.findById(req.params.id);
  if (!user) throw fail(404, 'Корисникот не е пронајден.');
  for (const trip of await Trip.find({ owner: user._id })) await removeTrip(trip._id);
  await Comment.deleteMany({ author: user._id });
  await Rating.deleteMany({ author: user._id });
  await user.deleteOne();
  res.status(204).end();
}
