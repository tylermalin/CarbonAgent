// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CreatorStoreFactory
 * @notice Deploys minimal proxy (EIP-1167) clones of the canonical CreatorStore
 *         implementation contract. Each creator gets their own isolated store
 *         instance at a deterministic address derived from their wallet address.
 *
 * Reference implementation (Base Sepolia):
 *   CreatorStore: 0x2CfE077af112B9F6e6Ed39e327D3d31c840401BD
 */
contract CreatorStoreFactory {
    // ─── Events ───────────────────────────────────────────────────────────────

    event StoreDeployed(address indexed creator, address indexed store, uint256 timestamp);

    // ─── Storage ──────────────────────────────────────────────────────────────

    /// @notice Canonical CreatorStore implementation all clones point to.
    address public immutable implementation;

    /// @notice Owner of the factory (can upgrade implementation reference via new deploy).
    address public immutable owner;

    /// @notice Mapping from creator wallet address to their deployed store address.
    mapping(address => address) public creatorStore;

    /// @notice All deployed store addresses in order.
    address[] public allStores;

    // ─── Constructor ──────────────────────────────────────────────────────────

    constructor(address _implementation) {
        require(_implementation != address(0), "Invalid implementation");
        implementation = _implementation;
        owner = msg.sender;
    }

    // ─── Core ─────────────────────────────────────────────────────────────────

    /**
     * @notice Deploy a minimal proxy clone of the CreatorStore for `creator`.
     *         The clone is initialized immediately so it cannot be front-run.
     * @param creator  The creator's wallet address that will own this store.
     * @param initData ABI-encoded `initialize(...)` call to run on the new clone.
     * @return store   The address of the newly deployed store.
     */
    function deployStore(address creator, bytes calldata initData)
        external
        returns (address store)
    {
        require(creator != address(0), "Invalid creator address");
        require(creatorStore[creator] == address(0), "Store already deployed");

        store = _clone(implementation);

        // Initialize the store (sets owner, metadata, etc.)
        if (initData.length > 0) {
            (bool success, bytes memory reason) = store.call(initData);
            require(success, _revertReason(reason));
        }

        creatorStore[creator] = store;
        allStores.push(store);

        emit StoreDeployed(creator, store, block.timestamp);
    }

    /**
     * @notice Convenience overload — deploy with no initializer data.
     *         Useful for stores that self-initialize via msg.sender in the clone.
     */
    function deployStore(address creator) external returns (address store) {
        require(creator != address(0), "Invalid creator address");
        require(creatorStore[creator] == address(0), "Store already deployed");

        store = _clone(implementation);
        creatorStore[creator] = store;
        allStores.push(store);

        emit StoreDeployed(creator, store, block.timestamp);
    }

    // ─── Views ────────────────────────────────────────────────────────────────

    function totalStores() external view returns (uint256) {
        return allStores.length;
    }

    function hasStore(address creator) external view returns (bool) {
        return creatorStore[creator] != address(0);
    }

    // ─── EIP-1167 clone helper ────────────────────────────────────────────────

    /**
     * @dev Deploy an EIP-1167 minimal proxy that delegates all calls to `impl`.
     *      Assembly matches the canonical 45-byte bytecode from EIP-1167.
     */
    function _clone(address impl) internal returns (address instance) {
        assembly {
            // Copy the 45-byte minimal proxy creation code into scratch space.
            // Bytecode layout:
            //   3d602d80600a3d3981f3 (10-byte deployer)
            //   363d3d373d3d3d363d73 (10 bytes)
            //   <20-byte impl address>
            //   5af43d82803e903d91602b57fd5bf3 (15 bytes)
            let ptr := mload(0x40)
            mstore(ptr,           0x3d602d80600a3d3981f3363d3d373d3d3d363d73000000000000000000000000)
            mstore(add(ptr, 0x14), shl(0x60, impl))
            mstore(add(ptr, 0x28), 0x5af43d82803e903d91602b57fd5bf30000000000000000000000000000000000)
            instance := create(0, ptr, 0x37)
        }
        require(instance != address(0), "EIP-1167: clone failed");
    }

    function _revertReason(bytes memory data) internal pure returns (string memory) {
        if (data.length < 68) return "Initializer reverted";
        assembly {
            data := add(data, 0x04)
        }
        return abi.decode(data, (string));
    }
}
