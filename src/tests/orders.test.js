import request from 'supertest';
import app from '../app.js';
import { User, Category, Product, Cart, Order, sequelize } from '../models/index.js';

describe('Orders API', () => {
  let customerToken;
  let productId;
  let userId;

  beforeAll(async () => {
    // Clean up in correct order
    await Order.destroy({ where: {} });
    await Cart.destroy({ where: {} });
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });

    // Create customer user directly
    const customerUser = await User.create({
      email: 'customer-orders-fixed@example.com',
      password: 'customer123',
      firstName: 'Customer',
      lastName: 'User',
      role: 'customer'
    });

    // Login to get valid token
    const customerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'customer-orders-fixed@example.com',
        password: 'customer123'
      });
    
    console.log('Customer login response:', customerLogin.body);
    
    if (customerLogin.body.data && customerLogin.body.data.token) {
      customerToken = customerLogin.body.data.token;
      userId = customerLogin.body.data.user.id;
      console.log('Customer token received via login:', customerToken.substring(0, 20) + '...');
    } else {
      throw new Error('Customer token not received via login: ' + JSON.stringify(customerLogin.body));
    }

    // Create category and product
    const category = await Category.create({
      name: 'Electronics-Orders-Fixed',
      description: 'Electronic devices'
    });

    const product = await Product.create({
      name: 'iPhone-Orders-Fixed',
      description: 'Smartphone',
      price: 999.99,
      stock: 10,
      categoryId: category.id
    });
    productId = product.id;
  });

  afterAll(async () => {
    await Order.destroy({ where: {} });
    await Cart.destroy({ where: {} });
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  describe('POST /api/orders', () => {
    it('should create order from cart', async () => {
      // Add item to cart first
      const cartResponse = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 1 });

      console.log('Cart response:', cartResponse.body);

      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: '123 Test Street, Test City, 12345'
        });

      console.log('Order response:', response.body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.order.totalAmount).toBe(999.99);
    });
  });

  describe('GET /api/orders', () => {
    it('should get customer orders', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`);

      console.log('Get orders response:', response.body);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});