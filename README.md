# 🎫 FAIRPASS - NFT Event Ticketing Platform

A modern, decentralized event ticketing platform built on the Sui blockchain. FAIRPASS transforms traditional event tickets into secure, verifiable NFTs that users fully own and can trade freely.

## ✨ Features

- **🎪 Event Creation**: Organizers can create events with detailed information, pricing, and capacity
- **🎫 NFT Tickets**: Every ticket is a unique NFT stored on the Sui blockchain
- **💰 Direct Sales**: Automated ticket purchasing with instant on-chain settlement
- **📱 QR Check-in**: Secure event entry with unique QR codes for each ticket
- **🛒 Secondary Market**: Trade tickets freely on the integrated marketplace
- **📊 Dashboard**: Comprehensive analytics for organizers and attendees
- **🔗 Wallet Integration**: Seamless connection with Sui wallets
- **📱 Clean UI**: Modern, responsive design with smooth animations

## 📁 Project Structure

```
fairpass/
├── contract/              # Move smart contract
│   ├── sources/
│   │   └── contract.move  # Main contract logic
│   ├── Move.toml         # Contract configuration
│   └── Move.lock         # Dependency lock file
└── front-end/            # React application
    ├── src/
    │   ├── components/   # Reusable UI components
    │   ├── App.tsx       # Main application component
    │   ├── constants.ts  # Contract addresses and config
    │   ├── index.css     # Clean design system styles
    │   └── main.tsx      # Application entry point
    ├── package.json      # Dependencies and scripts
    ├── vite.config.ts    # Build configuration
    └── index.html        # HTML template
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and pnpm
- Sui wallet (e.g., Sui Wallet browser extension)
- Some SUI tokens on Testnet for transactions

### Contract (Already Deployed)

**Network**: Sui Testnet

**Deployed Addresses**:
- Package ID: `0x8ea9eff3e366a3dc7fcccbf4b9b0c93304b3485f6c0ca38aac40815a120778c8`
- Treasury: `0xdc65a6e1b839be810d23f2c0318a983aa8c7ffd3284fad998eab6a2f186200a7`

### Frontend Setup

1. **Clone and navigate**:
   ```bash
   cd front-end
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Start development server**:
   ```bash
   pnpm dev
   ```

4. **Open in browser**:
   ```
   http://localhost:5174
   ```

## 🎯 How to Use

### For Event Organizers

1. **Connect Wallet**: Click "Connect Wallet" in the header
2. **Create Event**: Go to "Events" tab → Fill out event details
3. **Set Pricing**: Define ticket price and maximum capacity
4. **Manage Revenue**: Track sales and revenue in "Manage Events"
5. **Check-in Control**: Use QR codes to validate attendees

### For Event Attendees

1. **Connect Wallet**: Click "Connect Wallet" to get started
2. **Browse Events**: Explore available events in "Events" or "Show Events"
3. **Purchase Tickets**: Buy directly from organizers or secondary market
4. **Manage Collection**: View all tickets in "My Tickets" tab
5. **Trade Freely**: List tickets for resale in the marketplace
6. **Event Entry**: Use QR codes for secure check-in

### Dashboard Overview

- **📊 Statistics**: Total tickets, events, and platform metrics
- **⚡ Quick Actions**: Fast access to import, create, and trade
- **📈 Recent Activity**: Latest tickets and events on the platform
- **💼 Portfolio**: Your ticket collection and transaction history

## 🛠️ Tech Stack

### Smart Contract
- **Language**: Move
- **Blockchain**: Sui
- **Features**: NFT tickets, event management, marketplace

### Frontend
- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **Styling**: Custom CSS with design system
- **Wallet**: @mysten/dapp-kit
- **Blockchain**: @mysten/sui SDK

## 📋 Contract Functions

### Event Management
- `create_event()`: Create new events with full details
- `buy_event_ticket()`: Purchase tickets with NFT minting
- `deactivate_event()`: Close event sales (organizer only)
- `get_event_info()`: Retrieve event details

### Ticket Management
- `get_ticket_code()`: Generate QR codes for check-in
- `get_ticket_info()`: View ticket metadata and ownership
- `import_ticket()`: Import existing tickets
- `list_ticket()`: List tickets for secondary sale
- `buy_ticket()`: Purchase from marketplace

### Treasury
- `get_treasury_balance()`: Check platform funds
- `withdraw()`: Admin fund management

## 🔗 Useful Links

- [Sui Documentation](https://docs.sui.io/) - Official Sui docs
- [Sui Explorer](https://suiexplorer.com/?network=testnet) - Block explorer
- [Sui Wallet](https://chromewebstore.google.com/detail/sui-wallet/opcgpfmipidbgpenhmajoaamiepaikdn) - Browser wallet

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

We welcome contributions! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

For major changes, please open an issue first to discuss your ideas.

---

**Built with ❤️ on Sui blockchain**

*FAIRPASS - The future of event ticketing*
