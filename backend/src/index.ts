import express, { Request, Response } from 'express';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

// Configuration
const RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545';
const RWA_TOKEN_ADDRESS = process.env.RWA_TOKEN_ADDRESS || '';
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || '';

// ABI Interfaces
const RWA_TOKEN_ABI = [
  'function balanceOf(address account) public view returns (uint256)',
  'function decimals() public view returns (uint8)',
  'function name() public view returns (string)',
  'function symbol() public view returns (string)',
];

const TREASURY_ABI = [
  'function depositPreview(uint256 amount) external pure returns (uint256)',
  'function totalDeposits() external view returns (uint256)',
  'function getBalance() external view returns (uint256)',
  'event Deposit(indexed address user, uint256 amount, uint256 tokensReceived)',
  'event Withdrawal(indexed address user, uint256 amount)',
];

// Initialize provider
const provider = new ethers.JsonRpcProvider(RPC_URL);

// Contract instances
let rwaTokenContract: ethers.Contract | null = null;
let treasuryContract: ethers.Contract | null = null;

// Initialize contracts
async function initializeContracts() {
  if (RWA_TOKEN_ADDRESS && RWA_TOKEN_ADDRESS !== '') {
    rwaTokenContract = new ethers.Contract(
      RWA_TOKEN_ADDRESS,
      RWA_TOKEN_ABI,
      provider
    );
  }

  if (TREASURY_ADDRESS && TREASURY_ADDRESS !== '') {
    treasuryContract = new ethers.Contract(
      TREASURY_ADDRESS,
      TREASURY_ABI,
      provider
    );
  }
}

// Routes

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/balance/:wallet', async (req: Request, res: Response) => {
  try {
    const walletAddress = req.params.wallet;

    // Validate address
    if (!ethers.isAddress(walletAddress)) {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    if (!rwaTokenContract) {
      return res.status(500).json({ error: 'RWA Token contract not initialized' });
    }

    const balance = await rwaTokenContract.balanceOf(walletAddress);
    const decimals = await rwaTokenContract.decimals();
    const formattedBalance = ethers.formatUnits(balance, decimals);

    res.json({
      wallet: walletAddress,
      balance: balance.toString(),
      formattedBalance,
      decimals,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch balance',
      message: error.message,
    });
  }
});

app.get('/transactions/:wallet', async (req: Request, res: Response) => {
  try {
    const walletAddress = req.params.wallet;

    // Validate address
    if (!ethers.isAddress(walletAddress)) {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    // Mock transactions - in production, query events from contract
    const mockTransactions = [
      {
        hash: '0x' + '1'.repeat(64),
        type: 'deposit',
        from: walletAddress,
        to: TREASURY_ADDRESS,
        amount: '100000000000000000000', // 100 tokens
        timestamp: Math.floor(Date.now() / 1000) - 3600,
        blockNumber: 100,
      },
      {
        hash: '0x' + '2'.repeat(64),
        type: 'deposit',
        from: walletAddress,
        to: TREASURY_ADDRESS,
        amount: '50000000000000000000', // 50 tokens
        timestamp: Math.floor(Date.now() / 1000) - 7200,
        blockNumber: 95,
      },
      {
        hash: '0x' + '3'.repeat(64),
        type: 'transfer',
        from: walletAddress,
        to: '0x' + 'a'.repeat(40),
        amount: '25000000000000000000', // 25 tokens
        timestamp: Math.floor(Date.now() / 1000) - 10800,
        blockNumber: 90,
      },
    ];

    res.json({
      wallet: walletAddress,
      transactions: mockTransactions,
      count: mockTransactions.length,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch transactions',
      message: error.message,
    });
  }
});

app.post('/deposit-preview', async (req: Request, res: Response) => {
  try {
    const { amount } = req.body;

    // Validate input
    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    if (isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    if (!treasuryContract) {
      return res.status(500).json({ error: 'Treasury contract not initialized' });
    }

    const depositAmount = ethers.parseEther(amount.toString());
    const tokensToMint = await treasuryContract.depositPreview(depositAmount);

    res.json({
      depositAmount: amount,
      tokensToMint: ethers.formatEther(tokensToMint),
      ratio: '1:1', // 1 deposit token = 1 RWA token
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to get deposit preview',
      message: error.message,
    });
  }
});

app.get('/treasury/info', async (req: Request, res: Response) => {
  try {
    if (!treasuryContract) {
      return res.status(500).json({ error: 'Treasury contract not initialized' });
    }

    const totalDeposits = await treasuryContract.totalDeposits();
    const balance = await treasuryContract.getBalance();

    res.json({
      address: TREASURY_ADDRESS,
      totalDeposits: ethers.formatEther(totalDeposits),
      currentBalance: ethers.formatEther(balance),
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch treasury info',
      message: error.message,
    });
  }
});

app.get('/token/info', async (req: Request, res: Response) => {
  try {
    if (!rwaTokenContract) {
      return res.status(500).json({ error: 'RWA Token contract not initialized' });
    }

    const name = await rwaTokenContract.name();
    const symbol = await rwaTokenContract.symbol();
    const decimals = await rwaTokenContract.decimals();

    res.json({
      address: RWA_TOKEN_ADDRESS,
      name,
      symbol,
      decimals,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch token info',
      message: error.message,
    });
  }
});

// Error handling middleware
app.use((err: any, req: Request, res: Response) => {
  console.error(err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// Start server
const PORT = process.env.PORT || 3000;

async function startServer() {
  await initializeContracts();

  app.listen(PORT, () => {
    console.log(`
🚀 RWA Backend Server started on port ${PORT}
📝 API Documentation:
  - GET /health - Health check
  - GET /balance/:wallet - Get wallet balance
  - GET /transactions/:wallet - Get wallet transactions
  - POST /deposit-preview - Preview deposit tokens
  - GET /treasury/info - Get treasury info
  - GET /token/info - Get token info

⚠️  Environment variables:
  RPC_URL: ${RPC_URL}
  RWA_TOKEN_ADDRESS: ${RWA_TOKEN_ADDRESS || 'Not set'}
  TREASURY_ADDRESS: ${TREASURY_ADDRESS || 'Not set'}
    `);
  });
}

startServer().catch(console.error);
