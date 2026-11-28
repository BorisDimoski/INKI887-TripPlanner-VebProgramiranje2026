// Кириличните букви и други знаци можат да зафатат повеќе бајти при хеширање со bcrypt.
export function newPasswordByteError(password) {
  return new TextEncoder().encode(password).length > 72
    ? 'Лозинката е подолга од 72 бајти. Внеси пократка лозинка.'
    : '';
}
