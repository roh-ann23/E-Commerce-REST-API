import request from 'supertest';
import app from '../app.js';
import { User, Category, sequelize } from '../models/index.js';

describe('Categories API', () => {
  let adminToken;
  let customerToken;

  beforeAll(async () => {
    // Clean up in correct order to avoid foreign key constraints
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });

    // Create admin user - use simpler approach
    const adminUser = await User.create({
      email: 'admin-categories-direct@example.com',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin'
    });

    // Login to get valid token
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin-categories-direct@example.com',
        password: 'admin123'
      });
    
    console.log('Admin login response:', adminLogin.body);
    
    if (adminLogin.body.data && adminLogin.body.data.token) {
      adminToken = adminLogin.body.data.token;
      console.log('Admin token received via login:', adminToken.substring(0, 20) + '...');
    } else {
      throw new Error('Admin token not received via login: ' + JSON.stringify(adminLogin.body));
    }

    // Create customer user - use simpler approach
    const customerUser = await User.create({
      email: 'customer-categories-direct@example.com',
      password: 'customer123',
      firstName: 'Customer',
      lastName: 'User',
      role: 'customer'
    });

    // Login to get valid token
    const customerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'customer-categories-direct@example.com',
        password: 'customer123'
      });
    
    console.log('Customer login response:', customerLogin.body);
    
    if (customerLogin.body.data && customerLogin.body.data.token) {
      customerToken = customerLogin.body.data.token;
    } else {
      throw new Error('Customer token not received via login: ' + JSON.stringify(customerLogin.body));
    }
  });

  afterAll(async () => {
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  describe('POST /api/categories', () => {
    it('should create category as admin', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Electronics-Test-Fixed',
          description: 'Electronic devices'
        });

      console.log('Category creation response:', response.body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.category.name).toBe('Electronics-Test-Fixed');
    });

    it('should not create category as customer', async () => {
      const response = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Electronics-Customer-Fixed',
          description: 'Electronic devices'
        });

      console.log('Customer category creation response:', response.body);

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/categories', () => {
    it('should get all categories', async () => {
      // First create a category directly in database
      await Category.create({
        name: 'Test-Category-Direct-Fixed',
        description: 'Test Description'
      });

      const response = await request(app)
        .get('/api/categories');

      console.log('Get categories response:', {
        status: response.status,
        success: response.body.success,
        count: response.body.data?.categories?.length
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.categories.length).toBeGreaterThan(0);
    });
  });
});