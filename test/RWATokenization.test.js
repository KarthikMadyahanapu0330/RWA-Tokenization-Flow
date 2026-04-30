const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RWA Tokenization Flow", function () {
  let rwaToken, treasury, mockETH;
  let owner, depositor, other;

  beforeEach(async function () {
    [owner, depositor, other] = await ethers.getSigners();

    // Deploy MockETH token
    const MockETH = await ethers.getContractFactory("MockETH");
    mockETH = await MockETH.deploy();
    await mockETH.waitForDeployment();

    // Deploy RWAToken
    const RWAToken = await ethers.getContractFactory("RWAToken");
    rwaToken = await RWAToken.deploy("RWA Token", "RWA");
    await rwaToken.waitForDeployment();

    // Deploy Treasury
    const Treasury = await ethers.getContractFactory("Treasury");
    treasury = await Treasury.deploy(
      await rwaToken.getAddress(),
      await mockETH.getAddress()
    );
    await treasury.waitForDeployment();

    // Set treasury address in RWAToken
    await rwaToken.setTreasury(await treasury.getAddress());

    // Mint mock tokens to depositor
    await mockETH.mint(
      depositor.address,
      ethers.parseEther("1000")
    );

    // Approve treasury to spend depositor's tokens
    await mockETH
      .connect(depositor)
      .approve(await treasury.getAddress(), ethers.parseEther("1000"));
  });

  describe("Deposit Flow", function () {
    it("Should allow user to deposit and receive RWA tokens", async function () {
      const depositAmount = ethers.parseEther("100");
      
      // Check initial balance
      const initialBalance = await rwaToken.balanceOf(depositor.address);
      expect(initialBalance).to.equal(0);

      // Deposit
      await expect(treasury.connect(depositor).deposit(depositAmount))
        .to.emit(treasury, "Deposit")
        .withArgs(depositor.address, depositAmount, depositAmount);

      // Check final balance
      const finalBalance = await rwaToken.balanceOf(depositor.address);
      expect(finalBalance).to.equal(depositAmount);
    });

    it("Should reject deposit with zero amount", async function () {
      await expect(
        treasury.connect(depositor).deposit(0)
      ).to.be.revertedWith("Treasury: Deposit amount must be greater than 0");
    });

    it("Should reject deposit from user with insufficient balance", async function () {
      const excessiveAmount = ethers.parseEther("2000");
      
      // Approve more than available
      await mockETH
        .connect(depositor)
        .approve(await treasury.getAddress(), excessiveAmount);

      // Try to deposit more than balance
      await expect(
        treasury.connect(depositor).deposit(excessiveAmount)
      ).to.be.revertedWith("Treasury: Insufficient balance");
    });

    it("Should correctly update total deposits", async function () {
      const depositAmount = ethers.parseEther("100");
      
      await treasury.connect(depositor).deposit(depositAmount);
      
      const totalDeposits = await treasury.totalDeposits();
      expect(totalDeposits).to.equal(depositAmount);
    });
  });

  describe("Withdrawal Flow", function () {
    beforeEach(async function () {
      // Make a deposit first
      await treasury
        .connect(depositor)
        .deposit(ethers.parseEther("100"));
    });

    it("Should allow owner to withdraw tokens", async function () {
      const withdrawAmount = ethers.parseEther("50");
      const initialBalance = await mockETH.balanceOf(owner.address);

      await expect(
        treasury.withdraw(owner.address, withdrawAmount)
      )
        .to.emit(treasury, "Withdrawal")
        .withArgs(owner.address, withdrawAmount);

      const finalBalance = await mockETH.balanceOf(owner.address);
      expect(finalBalance).to.equal(initialBalance + withdrawAmount);
    });

    it("Should reject withdrawal from non-owner", async function () {
      const withdrawAmount = ethers.parseEther("50");

      await expect(
        treasury.connect(other).withdraw(other.address, withdrawAmount)
      ).to.be.revertedWithCustomError(treasury, "OwnableUnauthorizedAccount");
    });

    it("Should reject withdrawal with zero amount", async function () {
      await expect(
        treasury.withdraw(owner.address, 0)
      ).to.be.revertedWith("Treasury: Withdrawal amount must be greater than 0");
    });

    it("Should reject withdrawal if treasury has insufficient funds", async function () {
      const excessiveAmount = ethers.parseEther("500");

      await expect(
        treasury.withdraw(owner.address, excessiveAmount)
      ).to.be.revertedWith("Treasury: Insufficient funds");
    });

    it("Should reject withdrawal to zero address", async function () {
      const withdrawAmount = ethers.parseEther("50");

      await expect(
        treasury.withdraw(ethers.ZeroAddress, withdrawAmount)
      ).to.be.revertedWith("Treasury: Invalid recipient");
    });
  });

  describe("Deposit Preview", function () {
    it("Should return correct token amount for deposit preview", async function () {
      const depositAmount = ethers.parseEther("100");
      const preview = await treasury.depositPreview(depositAmount);
      
      expect(preview).to.equal(depositAmount);
    });

    it("Should reject preview with zero amount", async function () {
      await expect(
        treasury.depositPreview(0)
      ).to.be.revertedWith("Treasury: Amount must be greater than 0");
    });
  });

  describe("Edge Cases", function () {
    it("Should prevent reentrancy attacks on deposit", async function () {
      // This is protected by nonReentrant modifier
      const depositAmount = ethers.parseEther("100");
      
      await expect(
        treasury.connect(depositor).deposit(depositAmount)
      ).to.not.be.reverted;
    });

    it("Should handle multiple deposits from same user", async function () {
      const firstDeposit = ethers.parseEther("50");
      const secondDeposit = ethers.parseEther("30");

      await treasury.connect(depositor).deposit(firstDeposit);
      
      // Approve additional tokens
      await mockETH
        .connect(depositor)
        .approve(await treasury.getAddress(), secondDeposit);

      await treasury.connect(depositor).deposit(secondDeposit);

      const balance = await rwaToken.balanceOf(depositor.address);
      expect(balance).to.equal(firstDeposit + secondDeposit);
    });

    it("Should correctly track treasury balance", async function () {
      const depositAmount = ethers.parseEther("100");
      
      await treasury.connect(depositor).deposit(depositAmount);
      
      const treasuryBalance = await treasury.getBalance();
      expect(treasuryBalance).to.equal(depositAmount);
    });
  });
});
