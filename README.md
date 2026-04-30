# RWA Tokenization Flow

A simplified system that simulates a real-world asset (RWA) tokenization flow, including smart contracts, backend integration, and comprehensive testing.

## Project Structure

```
rwa-assignment/
├── contracts/              # Smart contracts (Solidity)
│   ├── RWAToken.sol       # ERC20 token representing RWA ownership
│   ├── Treasury.sol       # Manages deposits/withdrawals and minting
│   └── MockETH.sol        # Mock token for testing
├── backend/               # Node.js/TypeScript backend API
│   ├── src/
│   │   └── index.ts       # Express server with API endpoints
│   ├── package.json
│   └── tsconfig.json
├── test/                  # Smart contract tests
│   └── RWATokenization.test.js
├── hardhat.config.js      # Hardhat configuration
├── package.json           # Root dependencies
└── README.md              # This file
```

## Features

### Smart Contracts
- **RWAToken**: ERC20 token with treasury-controlled minting
- **Treasury**: Manages deposits, withdrawals, and token minting with access control
- **MockETH**: Mock ERC20 token for testing

### Backend APIs
- `GET /health` - Health check
- `GET /balance/:wallet` - Get RWA token balance for a wallet
- `GET /transactions/:wallet` - Get transaction history (mocked)
- `POST /deposit-preview` - Preview token amount for a deposit
- `GET /treasury/info` - Get treasury statistics
- `GET /token/info` - Get token information

### Test Coverage
- **Deposit Flow**: User deposits and receives tokens
- **Withdrawal Flow**: Owner withdrawals with access control
- **Edge Cases**: Input validation, reentrancy protection, balance tracking

## Installation

### Prerequisites
- Node.js >= 16.0.0
- npm >= 7.0.0

### Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd rwa-assignment
```

2. **Install root dependencies**
```bash
npm install
```

3. **Install backend dependencies**
```bash
cd backend
npm install
cd ..
```

## Running the Project

### Compile Smart Contracts
```bash
npx hardhat compile
```

### Run Tests
```bash
npx hardhat test
```

### Run Local Hardhat Node
```bash
npx hardhat node
```

### Start Backend Server
```bash
# Terminal 1: Start Hardhat node
npx hardhat node

# Terminal 2: Deploy contracts and start backend
npm run deploy:local
```

### Deploy Contracts Locally
```bash
npx hardhat run scripts/deploy.js --network localhost
```

## Design Decisions

### 1. Smart Contract Architecture
- **ERC20 Token**: Standard ERC20 implementation with Ownable access control
- **Treasury Pattern**: Separates asset management from token logic
- **Access Control**: Uses OpenZeppelin's Ownable for simplicity
- **Reentrancy Protection**: Treasury uses ReentrancyGuard on deposit/withdrawal

### 2. Deposit/Withdrawal Mechanism
- **Fixed Ratio**: 1 deposit token = 1 RWA token (scaled to 18 decimals)
- **Treasury Minting**: Only treasury can mint tokens
- **Owner Withdrawals**: Withdrawals are restricted to contract owner for safety

### 3. Backend Integration
- **Ethers.js v6**: Modern Ethereum library for contract interaction
- **Express.js**: Lightweight REST API framework
- **TypeScript**: Type safety and better developer experience
- **Environment Variables**: Configuration via .env files

### 4. Testing Strategy
- **Hardhat Tests**: Uses Mocha + Chai framework
- **Full Coverage**: Tests deposit, withdrawal, and edge cases
- **Event Emission**: Verifies correct event logging
- **Error Handling**: Tests authorization and validation

## Contract Deployment

### Local Deployment (Hardhat)
```bash
npx hardhat run scripts/deploy.js --network hardhat
```

### Testnet Deployment (e.g., Sepolia)
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Environment Variables for Testnet
Create `.env` file:
```
PRIVATE_KEY=<your-private-key>
SEPOLIA_RPC_URL=<infura-or-alchemy-url>
```

## API Usage Examples

### Get Wallet Balance
```bash
curl http://localhost:3000/balance/0x1234567890123456789012345678901234567890
```

### Get Transactions
```bash
curl http://localhost:3000/transactions/0x1234567890123456789012345678901234567890
```

### Preview Deposit
```bash
curl -X POST http://localhost:3000/deposit-preview \
  -H "Content-Type: application/json" \
  -d '{"amount": "100"}'
```

### Get Treasury Info
```bash
curl http://localhost:3000/treasury/info
```

## Testing

### Run All Tests
```bash
npx hardhat test
```

### Run Tests with Gas Report
```bash
npx hardhat test --network hardhat
```

### Test Coverage
The test suite includes:
- ✅ Deposit flow with balance verification
- ✅ Withdrawal flow with access control
- ✅ Zero amount rejection
- ✅ Insufficient balance handling
- ✅ Unauthorized access prevention
- ✅ Multiple deposits tracking
- ✅ Treasury balance management

## Security Considerations

1. **Reentrancy Protection**: Treasury uses nonReentrant modifier
2. **Access Control**: Owner-only withdrawal function
3. **Input Validation**: All amounts validated for positivity
4. **Zero Address Checks**: Prevents minting/withdrawing to zero address
5. **Approval Pattern**: Uses standard ERC20 approve/transfer

## Future Enhancements

- [ ] Role-based access control (RBAC)
- [ ] Dynamic mint ratio based on valuation
- [ ] Multi-sig treasury for production
- [ ] Event indexing and querying (Subgraph)
- [ ] Frontend dApp for user interaction
- [ ] Redemption mechanism for token holders

## Troubleshooting

### Contract Compilation Errors
```bash
# Clean compilation artifacts
npx hardhat clean
npx hardhat compile
```

### Tests Failing
```bash
# Make sure Hardhat is properly installed
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Clear cache and recompile
npx hardhat clean && npx hardhat compile && npx hardhat test
```

### Backend Connection Issues
- Verify Hardhat node is running: `npx hardhat node`
- Check RPC_URL in backend/.env
- Ensure contract addresses are set correctly

## License

MIT

## Support

For issues or questions, please open an issue on the GitHub repository.
