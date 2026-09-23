import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'node:url';
const string = { type: 'string' };
export const specification = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Pateka REST API',
      version: '1.0.0',
      description:
        'MERN university project. Dates use YYYY-MM-DD; amounts use EUR. Protected operations return 401/403; validation errors return 400.',
    },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        dbKey: { type: 'apiKey', in: 'header', name: 'X-DB-Key' },
      },
      parameters: {
        tripId: { in: 'path', name: 'tripId', required: true, schema: string },
        id: { in: 'path', name: 'id', required: true, schema: string },
      },
      schemas: {
        Login: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
          },
        },
        Register: {
          type: 'object',
          required: ['name', 'surname', 'email', 'password'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 60 },
            surname: { type: 'string', minLength: 2, maxLength: 60 },
            email: { type: 'string', format: 'email' },
            password: {
              type: 'string',
              minLength: 8,
              maxLength: 72,
              description: 'At least one Latin letter and one digit',
            },
          },
        },
        TripInput: {
          type: 'object',
          required: [
            'title',
            'destination',
            'startDate',
            'endDate',
            'budget',
            'visibility',
            'cover',
            'stops',
          ],
          properties: {
            title: { type: 'string', minLength: 3, maxLength: 100 },
            destination: { type: 'string', minLength: 2, maxLength: 100 },
            description: { type: 'string', maxLength: 1500 },
            startDate: { type: 'string', format: 'date' },
            endDate: { type: 'string', format: 'date' },
            budget: { type: 'number', minimum: 0, maximum: 1000000 },
            visibility: { type: 'string', enum: ['public', 'private'] },
            cover: { type: 'string', enum: ['lake', 'city', 'mountain'] },
            stops: {
              type: 'array',
              minItems: 1,
              maxItems: 10,
              items: {
                type: 'object',
                required: ['city', 'place'],
                properties: { city: string, place: string },
              },
            },
          },
        },
        ActivityInput: {
          type: 'object',
          required: ['title', 'date', 'time', 'category'],
          properties: {
            title: string,
            date: { type: 'string', format: 'date' },
            time: { type: 'string', example: '10:00' },
            category: { type: 'string', enum: ['visit', 'food', 'transport', 'stay'] },
            notes: string,
          },
        },
        ExpenseInput: {
          type: 'object',
          required: ['title', 'amount', 'category'],
          properties: {
            title: string,
            amount: { type: 'number', minimum: 0.01, maximum: 1000000 },
            category: { type: 'string', enum: ['food', 'transport', 'stay', 'other'] },
          },
        },
        CommentInput: {
          type: 'object',
          required: ['text'],
          properties: { text: { type: 'string', minLength: 2, maxLength: 500 } },
        },
      },
    },
  },
  apis: [
    fileURLToPath(new URL('./routes.js', import.meta.url)),
    fileURLToPath(new URL('./routes.children.js', import.meta.url)),
  ],
});
