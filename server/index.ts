import express from 'express';
import cors from 'cors';
import { env } from './config.js';
import routes from './routes.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);

app.use((_req, res) => { res.status(404).json({ error: 'Not found' }); });

app.listen(env.PORT, () => {
  console.log(`DisplacementIQ API running on http://localhost:${env.PORT}`);
});
