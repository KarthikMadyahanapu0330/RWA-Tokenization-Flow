//SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;


import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RWAToken is ERC20, Ownable {
    address public treasury;

    event TreasurySet(address indexed newTreasury);

    modifier onlyTreasury() {
        require(msg.sender == treasury, "RWAToken: Only treasury can mint");
        _;
    }

    constructor(string memory name, string memory symbol) 
        ERC20(name, symbol) 
        Ownable(msg.sender) 
    {}

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "RWAToken: Invalid treasury address");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }

    function mint(address to, uint256 amount) external onlyTreasury {
        require(to != address(0), "RWAToken: Cannot mint to zero address");
        require(amount > 0, "RWAToken: Amount must be greater than 0");
        _mint(to, amount);
    }

    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }

    function burnFrom(address account, uint256 amount) external onlyTreasury {
        uint256 currentAllowance = allowance(account, msg.sender);
        if (currentAllowance != type(uint256).max) {
            _approve(account, msg.sender, currentAllowance - amount);
        }
        _burn(account, amount);
    }
}
