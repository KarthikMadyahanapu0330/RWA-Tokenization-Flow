//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./RWAToken.sol";

/**
 * @title Treasury
 * @dev Manages deposits and withdrawals, mints RWA tokens
 */
contract Treasury is Ownable, ReentrancyGuard {
    RWAToken public rwaToken;
    IERC20 public depositToken;
    
    uint256 public constant MINT_RATIO = 1e18; // 1 deposit token = 1 RWA token (with 18 decimals)
    uint256 public totalDeposits;

    event Deposit(address indexed user, uint256 amount, uint256 tokensReceived);
    event Withdrawal(address indexed user, uint256 amount);
    event TokenSet(address indexed newToken);
    event DepositTokenSet(address indexed newDepositToken);

    constructor(address _rwaToken, address _depositToken) 
        Ownable(msg.sender) 
    {
        require(_rwaToken != address(0), "Treasury: Invalid RWA token address");
        require(_depositToken != address(0), "Treasury: Invalid deposit token address");
        
        rwaToken = RWAToken(_rwaToken);
        depositToken = IERC20(_depositToken);
    }

    /**
     * @dev Deposit tokens to receive RWA tokens
     * @param amount Amount of deposit tokens to deposit
     */
    function deposit(uint256 amount) external nonReentrant {
        require(amount > 0, "Treasury: Deposit amount must be greater than 0");
        require(
            depositToken.balanceOf(msg.sender) >= amount,
            "Treasury: Insufficient balance"
        );

        // Transfer deposit tokens from user to treasury
        bool success = depositToken.transferFrom(msg.sender, address(this), amount);
        require(success, "Treasury: Transfer failed");

        // Calculate tokens to mint
        uint256 tokensToMint = (amount * MINT_RATIO) / 1e18;

        // Update total deposits
        totalDeposits += amount;

        // Mint RWA tokens to user
        rwaToken.mint(msg.sender, tokensToMint);

        emit Deposit(msg.sender, amount, tokensToMint);
    }

    /**
     * @dev Withdraw tokens - only owner can initiate withdrawals
     * @param to Address to withdraw to
     * @param amount Amount of deposit tokens to withdraw
     */
    function withdraw(address to, uint256 amount) external onlyOwner nonReentrant {
        require(to != address(0), "Treasury: Invalid recipient");
        require(amount > 0, "Treasury: Withdrawal amount must be greater than 0");
        require(
            depositToken.balanceOf(address(this)) >= amount,
            "Treasury: Insufficient funds"
        );

        totalDeposits -= amount;
        
        bool success = depositToken.transfer(to, amount);
        require(success, "Treasury: Withdrawal failed");

        emit Withdrawal(to, amount);
    }

    /**
     * @dev Preview how many tokens would be minted for a given deposit
     */
    function depositPreview(uint256 amount) external pure returns (uint256) {
        require(amount > 0, "Treasury: Amount must be greater than 0");
        return (amount * MINT_RATIO) / 1e18;
    }

    /**
     * @dev Get treasury balance
     */
    function getBalance() external view returns (uint256) {
        return depositToken.balanceOf(address(this));
    }

    /**
     * @dev Emergency withdraw function (only owner)
     */
    function emergencyWithdraw(address token, address to, uint256 amount) 
        external 
        onlyOwner 
    {
        require(to != address(0), "Treasury: Invalid recipient");
        IERC20(token).transfer(to, amount);
    }
}
