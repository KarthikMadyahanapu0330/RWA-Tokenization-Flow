//SPDX-License-Identifier: MITgit 
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockETH
 * @dev Mock ERC20 token to simulate ETH deposits for testing
 */
contract MockETH is ERC20 {
    constructor() ERC20("Mock ETH", "METH") {
        _mint(msg.sender, 1000000 * 10 ** 18);
    }

    /**
     * @dev Allow anyone to mint tokens for testing
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
