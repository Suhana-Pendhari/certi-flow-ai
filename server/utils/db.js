import mongoose from 'mongoose';

const connectDB = async (retries = 5, delay = 5000) => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected. Attempting to reconnect...');
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });
      console.log('MongoDB connected successfully');
      return;
    } catch (error) {
      const isDnsError = error.message?.includes('ENOTFOUND') || error.message?.includes('querySrv');
      const isTimeoutError = error.message?.includes('timed out') || error.message?.includes('ETIMEDOUT');
      
      console.error(`MongoDB connection attempt ${attempt}/${retries} failed:`, error.message);
      
      if (isDnsError) {
        console.error('⚠️  DNS resolution failed. This usually means:');
        console.error('   1. MongoDB Atlas Network Access: Add 0.0.0.0/0 to allow all IPs (or Render\'s IPs)');
        console.error('   2. Check your MONGODB_URI in Render environment variables');
        console.error('   3. Verify cluster name and region in Atlas dashboard');
      }
      
      if (attempt === retries) {
        console.error('❌ Failed to connect to MongoDB after all retries. Starting server anyway...');
        console.error('   The API will return 500 errors until MongoDB connection is established.');
        return; // Don't throw — allow server to start
      }
      
      console.log(`Retrying in ${delay / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

export const isDbConnected = () => mongoose.connection.readyState === 1;

export default connectDB;
