import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface Order {
  id: string;
  category: string;
  name: string;
  drink: string;
  status: 'pending' | 'preparing' | 'delivering' | 'completed';
  timestamp: number;
  cupType?: string;
  strawType?: string;
}

// In-memory simple storage for orders
let orders: Order[] = [];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoints
  app.get('/api/orders', (req, res) => {
    res.json(orders);
  });

  app.post('/api/orders', (req, res) => {
    const { category, name, drink, cupType, strawType } = req.body;
    if (!category || !name || !drink) {
      return res.status(400).json({ error: '필수 정보가 누락되었습니다.' });
    }

    const newOrder: Order = {
      id: `order-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      category,
      name,
      drink,
      status: 'pending',
      timestamp: Date.now(),
      cupType: cupType || 'normal',
      strawType: strawType || 'none'
    };

    orders.unshift(newOrder); // Add to the beginning of the list
    res.status(201).json(newOrder);
  });

  app.put('/api/orders/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const orderIndex = orders.findIndex(o => o.id === id);
    if (orderIndex === -1) {
      return res.status(404).json({ error: '주문을 찾을 수 없습니다.' });
    }

    orders[orderIndex] = {
      ...orders[orderIndex],
      status: status || orders[orderIndex].status
    };

    res.json(orders[orderIndex]);
  });

  app.delete('/api/orders/:id', (req, res) => {
    const { id } = req.params;
    orders = orders.filter(o => o.id !== id);
    res.json({ success: true });
  });

  app.post('/api/orders/reset', (req, res) => {
    orders = [];
    res.json({ success: true });
  });

  // Serve static assets / Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error starting server:', err);
});
