<div align="center">
  <a href="https://flare.network/" target="blank"> <img src="https://content.flare.network/Flare-2.svg" width="300" alt="Flare Logo" /> </a>
</div>

Flare: Transaction verification tool

The repository contains a command line interface tool for verification of transactions on Flare and Songbird networks, as well as on Coston and Coston2 test networks, prior to their signing.

This tool mitigates the main challenges encountered during transaction signing:
1. Unauthorized alterations to the transaction without user's knowledge before sending it to the wallet.
2. The absence of visibility into the transaction's content or parameters during the signing process (i.e., blind signing).
3. Uncertainty regarding the origin of the called contract, specifically whether it was published by Flare.

## Installation

This tool requires Node.js 24 or later. You can then verify transactions either by using `npx` (see below) or by cloning this repository and running scripts via [pnpm](https://pnpm.io) (see below). If you cloned the repository, first run:
```
corepack enable
pnpm install
```

## Verification process

First, the site/dApp needs to show the user a (zipped) unsigned transaction that was sent to the wallet (in base64 or hex encoding).

The unsigned transaction (`input`) can then be checked with the verification tool by running:
```
npx @flarenetwork/flare-tx-verifier input
```
or (if you cloned the repository)
```
pnpm verify input
```
Alternatively, the above commands can be used without `input`. The input is then being continuously read from the clipboard.

The output will include the following parameters (depending on the type of transaction):

| Output parameter | Description |
| :----: | ----- |
| network | Network name, e.g. Flare Mainnet. For non-flare networks, chainID is returned. |
| description | Description of the transaction type: "Funds transfer on C-chain", "Contract call on C-chain", "Export from C-chain", "Import to C-chain", "Export from P-chain", "Import to P-chain", "Funds transfer on P-chain", "Stake on P-chain", "Add validator on P-chain", "Add auto-renewed validator on P-chain", "Update auto-renewed validator on P-chain", "Remove auto-renewed validator on P-chain". |
| recipients | Recipient(s) of funds or the address of the contract called. |
| values | Amount of funds transferred or staked, in the network's currency (FLR, SGB, C2FLR or CFLR). |
| fee | Transfer fee stated (if specified in transaction before sending it to the wallet), in the network's currency. |
| contractName | When calling a C-chain contract, its name will be returned (if it exists). |
| contractMethod | When calling a C-chain contract, the method called will be returned (if it can be decoded). |
| contractMethodABI | When calling a C-chain contract, the ABI specification of the method called will be returned in JSON format. |
| contractData | When calling a C-chain contract, the data field is returned (in hex format). |
| isFlareNetworkContract | When calling a C-chain contract, it returns true/false, depending if the contract was deployed by Flare. |
| parameters | When calling a C-chain contract, the method's parameters are returned. For staking and validator transactions, the staking parameters are returned (see below). |
| safeTxData | When calling a C-chain contract to execute a safe transaction (i.e., a transaction that is initiated from a Safe smart account), the decoded data of the safe transaction is returned. If the safe transaction is a contract call, it contains the following properties (described above): contractName, contractMethod, contractMethodABI, isFlareNetworkContract, parameters. |
| warnings | Warnings are returned for suspicious data (e.g., "Funds will be locked after transfer."). |
| messageToSign | Hash sent to the wallet to sign. Useful for confirming P-chain transactions. |

When staking or adding a validator, the returned staking parameters are the following:
| Parameters | Description |
| :----: | ----- |
| nodeId | Identifier of the validator node that you want to stake to. |
| startTime | Proposed starting time of the stake (in local time). Not returned for auto-renewed validators, which start validating as soon as the transaction is accepted. |
| endTime | Proposed ending time of the stake (in local time). Not returned for auto-renewed validators. |
| delegationFee | Proposed node fee in % (if you want to initialize staking on a validator node). |
| period | Auto-renewed validators only. Duration of a validation period, after which the validation is automatically renewed. When updating, it applies to the subsequent validation periods. Zero means the validation is not renewed after the current validation period, and the stake is then returned. |
| validatorAuthority | Auto-renewed validators only (when adding). Address that can update or remove the validator. |
| validatorTxId | Auto-renewed validators only (when updating or removing). Identifier of the transaction that added the validator. |

> [!IMPORTANT]
> **TO VERIFY A TRANSACTION PLEASE CHECK THE FOLLOWING:**
> 1. If the output parameters represent the transaction that you want to sign (i.e., the network, recipients, value, contract or staking parameters etc. are correct).
> 2. For **C-chain transactions** (transferring funds and contract calls) check if the wallet shows the same network, recipients, value and contractData as the verification tool.
> 3. For **P-chain transactions** (importing/exporting funds and staking) check if the hash you are signing matches the `messageToSign` value (note that some hashes do not include the starting `0x`; this is OK).
