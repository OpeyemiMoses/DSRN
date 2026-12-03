// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {DsrnRegistry} from "../src/DsrnRegistry.sol";

interface VmBroadcast {
    function startBroadcast() external;
    function stopBroadcast() external;
}

contract DeployDsrnRegistry {
    VmBroadcast private constant vm =
        VmBroadcast(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (DsrnRegistry deployed) {
        vm.startBroadcast();
        deployed = new DsrnRegistry();
        vm.stopBroadcast();
    }
}
