/**
 * @openapi
 * /trips/{tripId}/activities:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Додавање активност (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ActivityInput'}
 *     responses:
 *       '201': {description: Записот е создаден}
 * /trips/{tripId}/activities/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Уредување активност (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ActivityInput'}
 *     responses:
 *       '200': {description: Записот е ажуриран}
 *   delete:
 *     summary: Бришење активност (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 */
/**
 * @openapi
 * /trips/{tripId}/expenses:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Додавање трошок (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ExpenseInput'}
 *     responses:
 *       '201': {description: Записот е создаден}
 * /trips/{tripId}/expenses/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Уредување трошок (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ExpenseInput'}
 *     responses:
 *       '200': {description: Записот е ажуриран}
 *   delete:
 *     summary: Бришење трошок (сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 */
/**
 * @openapi
 * /trips/{tripId}/comments:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Додавање коментар (најавен корисник)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/CommentInput'}
 *     responses:
 *       '201': {description: Записот е создаден}
 * /trips/{tripId}/comments/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Уредување коментар (автор или администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/CommentInput'}
 *     responses:
 *       '200': {description: Записот е ажуриран}
 *   delete:
 *     summary: Бришење коментар (автор, сопственик на патувањето или администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 */
/**
 * @openapi
 * /trips/{tripId}/ratings:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   put:
 *     summary: Додавање или промена на сопствената оценка за туѓо патување
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [value]
 *             properties:
 *               value: {type: integer, minimum: 1, maximum: 5}
 *     responses:
 *       '200': {description: Оценката е зачувана}
 * /trips/{tripId}/ratings/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   delete:
 *     summary: Отстранување оценка (автор на оценката или администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 */
