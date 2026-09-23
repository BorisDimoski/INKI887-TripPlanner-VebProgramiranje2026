// Small client models mirror the six MongoDB document types.
export class User {
  constructor(data = {}) {
    Object.assign(this, { name: '', surname: '', email: '', role: 'user' }, data);
  }
}
export class Trip {
  constructor(data = {}) {
    Object.assign(
      this,
      {
        title: '',
        destination: '',
        description: '',
        startDate: '',
        endDate: '',
        budget: 0,
        visibility: 'private',
        cover: 'lake',
        stops: [{ city: '', place: '' }],
      },
      data,
    );
  }
}
export class Activity {
  constructor(data = {}) {
    Object.assign(this, { title: '', date: '', time: '09:00', category: 'visit', notes: '' }, data);
  }
}
export class Expense {
  constructor(data = {}) {
    Object.assign(this, { title: '', amount: '', category: 'food' }, data);
  }
}
export class Comment {
  constructor(data = {}) {
    Object.assign(this, { text: '' }, data);
  }
}
export class Rating {
  constructor(data = {}) {
    Object.assign(this, { value: 5 }, data);
  }
}
