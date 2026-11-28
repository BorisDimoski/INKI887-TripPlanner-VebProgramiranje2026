// Класите задаваат почетни вредности за формите. Object.assign ги заменува тие вредности со достапните податоци од data.
export class User {
  constructor(data = {}) {
    Object.assign(this, { name: '', surname: '', email: '', role: 'user' }, data);
  }
}
// Новото патување почнува како приватен план со една празна станица, за веднаш да може да се внесе првиот град.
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
// Новата активност има почетен час и категорија. Формата го поставува датумот според почетокот на патувањето.
export class Activity {
  constructor(data = {}) {
    Object.assign(this, { title: '', date: '', time: '09:00', category: 'visit', notes: '' }, data);
  }
}
// Износот почнува како празно поле. Пред зачувување формата го претвора внесот во број.
export class Expense {
  constructor(data = {}) {
    Object.assign(this, { title: '', amount: '', category: 'food' }, data);
  }
}
// Нов коментар почнува со празен текст. Од серверот се додаваат и податоците за авторот.
export class Comment {
  constructor(data = {}) {
    Object.assign(this, { text: '' }, data);
  }
}
// Оценката е запишана во value. При читање на постоечка оцена се презема вредноста од серверот.
export class Rating {
  constructor(data = {}) {
    Object.assign(this, { value: 5 }, data);
  }
}
