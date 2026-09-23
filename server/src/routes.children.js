/**
 * @openapi
 * /trips/{tripId}/activities:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Create Activity (comments require login; others require owner or admin)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ActivityInput'}
 *     responses:
 *       '201': {description: Created}
 * /trips/{tripId}/activities/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Update Activity (author or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ActivityInput'}
 *     responses:
 *       '200': {description: Updated}
 *   delete:
 *     summary: Delete Activity (author, trip owner or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 */
/**
 * @openapi
 * /trips/{tripId}/expenses:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Create Expense (comments require login; others require owner or admin)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ExpenseInput'}
 *     responses:
 *       '201': {description: Created}
 * /trips/{tripId}/expenses/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Update Expense (author or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ExpenseInput'}
 *     responses:
 *       '200': {description: Updated}
 *   delete:
 *     summary: Delete Expense (author, trip owner or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 */
/**
 * @openapi
 * /trips/{tripId}/comments:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   post:
 *     summary: Create Comment (comments require login; others require owner or admin)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/CommentInput'}
 *     responses:
 *       '201': {description: Created}
 * /trips/{tripId}/comments/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Update Comment (author or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/CommentInput'}
 *     responses:
 *       '200': {description: Updated}
 *   delete:
 *     summary: Delete Comment (author, trip owner or admin for comments; owner or admin for others)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 */
/**
 * @openapi
 * /trips/{tripId}/ratings:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   put:
 *     summary: Create or replace your rating, except on your own trip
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
 *       '200': {description: Rating saved}
 * /trips/{tripId}/ratings/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *     - {$ref: '#/components/parameters/id'}
 *   delete:
 *     summary: Remove a rating (author or administrator)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 */
