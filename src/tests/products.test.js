import request from 'supertest';
import app from '../app.js';
import { User, Category, Product, sequelize } from '../models/index.js';

describe('Products API', () => {
  let adminToken;
  let categoryId;

  beforeAll(async () => {
    // Clean up in correct order
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });

    // Create admin user
    const adminResponse = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'admin-products-fixed@example.com',
        password: 'admin123',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin'
      });
    
    if (adminResponse.body.data && adminResponse.body.data.token) {
      adminToken = adminResponse.body.data.token;
    } else {
      throw new Error('Admin token not received: ' + JSON.stringify(adminResponse.body));
    }

    // Create category and verify it exists
    const category = await Category.create({
      name: 'Electronics-Products-Fixed',
      description: 'Electronic devices'
    });
    categoryId = category.id;

    // Verify category was created
    const foundCategory = await Category.findByPk(categoryId);
    if (!foundCategory) {
      throw new Error('Category not found after creation');
    }
    console.log('Category created successfully:', foundCategory.name);
  });

  afterAll(async () => {
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  describe('POST /api/products', () => {
    it('should create product as admin', async () => {
      console.log('Using categoryId:', categoryId);
      console.log('Using adminToken:', adminToken.substring(0, 20) + '...');

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name', 'iPhone-Test-Fixed')
        .field('description', 'Smartphone')
        .field('price', '999.99')
        .field('stock', '10')
        .field('categoryId', categoryId);

      console.log('Product creation response:', response.body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.product.name).toBe('iPhone-Test-Fixed');
    });
  });

  describe('GET /api/products', () => {
    beforeAll(async () => {
      // Clean products first
      await Product.destroy({ where: {} });
      
      try {
        // Create test products directly in database (bypass API)
        await Product.create({
          name: 'iPhone-Filter-Fixed',
          description: 'Smartphone',
          price: 999.99,
          stock: 10,
          categoryId
        });
        
        await Product.create({
          name: 'T-Shirt-Filter-Fixed',
          description: 'Cotton t-shirt',
          price: 25.99,
          stock: 50,
          categoryId
        });
        console.log('Test products created successfully');
      } catch (error) {
        console.error('Error creating test products:', error);
        throw error;
      }
    });

    it('should get all products', async () => {
      const response = await request(app)
        .get('/api/products');

      console.log('Get all products response:', {
        status: response.status,
        success: response.body.success,
        count: response.body.data?.products?.length
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.products.length).toBe(2);
    });

    it('should filter products by price range', async () => {
      const response = await request(app)
        .get('/api/products?minPrice=500&maxPrice=1000');

      console.log('Price filter response:', {
        status: response.status,
        products: response.body.data?.products
      });

      expect(response.status).toBe(200);
      expect(response.body.data.products.length).toBe(1);
      expect(response.body.data.products[0].name).toBe('iPhone-Filter-Fixed');
    });
  });
});