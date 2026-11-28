import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'node:url';
const string = { type: 'string' };
const newPassword = {
  type: 'string', format: 'password', minLength: 8, maxLength: 72,
  description: 'Најмалку една латинична буква и една цифра. Најмногу 72 бајти во UTF-8.',
};
// Описите на рутите и заедничките шеми ја формираат документацијата достапна во Swagger UI.
export const specification = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'REST API за Патека',
      version: '1.0.0',
      description:
        'Универзитетски MERN проект. Датумите се во формат YYYY-MM-DD, а износите се во евра (EUR). За заштитените операции, 401 означува дека е потребна најава, а 403 дека корисникот нема дозвола. Невалидниот внес враќа 400.',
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
            password: newPassword,
          },
        },
        ForgotPassword: {
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } },
        },
        ResetPassword: {
          type: 'object',
          required: ['token', 'password'],
          properties: { token: { type: 'string', pattern: '^[0-9a-f]{64}$' }, password: newPassword },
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
    fileURLToPath(new URL('./photos.js', import.meta.url)),
    fileURLToPath(new URL('./routes.js', import.meta.url)),
    fileURLToPath(new URL('./routes.children.js', import.meta.url)),
  ],
});
