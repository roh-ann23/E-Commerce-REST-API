import request from 'supertest';
import app from '../app.js';
import { User, Category, Product, Cart, sequelize } from '../models/index.js';

describe('Cart API', () => {
  let customerToken;
  let productId;

  beforeAll(async () => {
    // Clean up in correct order
    await Cart.destroy({ where: {} });
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });

    // Create customer user
    const customerResponse = await request(app)
      .post('/api/auth/signup')
      .send({
        email: 'customer-cart@example.com',
        password: 'customer123',
        firstName: 'Customer',
        lastName: 'User'
      });
    
    if (customerResponse.body.data && customerResponse.body.data.token) {
      customerToken = customerResponse.body.data.token;
    } else {
      throw new Error('Customer token not received: ' + JSON.stringify(customerResponse.body));
    }

    // Create category and product
    const category = await Category.create({
      name: 'Electronics-Cart',
      description: 'Electronic devices'
    });

    const product = await Product.create({
      name: 'iPhone-Cart',
      description: 'Smartphone',
      price: 999.99,
      stock: 10,
      categoryId: category.id
    });
    productId = product.id;
  });

  afterAll(async () => {
    await Cart.destroy({ where: {} });
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await User.destroy({ where: {} });
    await sequelize.close();
  });

  describe('POST /api/cart', () => {
    it('should add product to cart', async () => {
      const response = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          productId,
          quantity: 2
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cartItem.quantity).toBe(2);
    });
  });

  describe('GET /api/cart', () => {
    it('should get user cart', async () => {
      // First add item to cart
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 1 });

      const response = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.cartItems.length).toBe(1);
    });
  });
});