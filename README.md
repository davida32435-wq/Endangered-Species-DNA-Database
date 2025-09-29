# 🦒 Endangered Species DNA Database

Welcome to a decentralized solution for protecting endangered species! This Web3 project uses the Stacks blockchain and Clarity smart contracts to create an immutable DNA database, ensuring provenance verification to combat illegal trade.

## ✨ Features

🔒 **Immutable DNA Records**: Store DNA profiles of endangered species securely on the blockchain.  
✅ **Provenance Verification**: Verify the origin and authenticity of species to prevent illegal trade.  
📊 **Sample Tracking**: Track DNA samples from collection to verification.  
🛡️ **Access Control**: Restrict sensitive operations to authorized conservationists and authorities.  
🔍 **Audit Trail**: Maintain a transparent log of all DNA registrations and verifications.  
🚫 **Duplicate Prevention**: Ensure no duplicate DNA records are registered.  
🌍 **Global Accessibility**: Enable worldwide access for authorized entities to verify species' provenance.

## 🛠 How It Works

### For Conservationists
1. **Register DNA Sample**:
   - Generate a unique hash of the DNA sequence (e.g., SHA-256).
   - Submit the hash, species name, sample ID, and collection details via the `register-dna` function.
   - Only authorized conservationists can register DNA.
2. **Update Sample Status**:
   - Update sample status (e.g., "verified," "transferred") using the `update-sample-status` function.
3. **Transfer Ownership**:
   - Transfer sample custody to another authorized entity using the `transfer-sample` function.

### For Authorities/Verifiers
1. **Verify Provenance**:
   - Use `verify-dna` to confirm the DNA hash matches a registered record.
   - Access sample details (e.g., species, collection location) via `get-dna-details`.
2. **Audit Records**:
   - Retrieve the audit trail of a sample’s registration and updates using `get-audit-trail`.

### For Admins
1. **Manage Access**:
   - Add or remove authorized conservationists using the `add-authorized-user` and `remove-authorized-user` functions.
2. **Update Species List**:
   - Maintain a list of endangered species using the `add-species` and `remove-species` functions.

## 📚 Smart Contracts

The project consists of 8 Clarity smart contracts, each handling specific functionality:

1. **dna-registry.clar**:
   - Core contract for registering and storing DNA sample records.
   - Functions: `register-dna`, `get-dna-details`, `verify-dna`.

2. **sample-tracking.clar**:
   - Tracks the status and custody of DNA samples.
   - Functions: `update-sample-status`, `transfer-sample`.

3. **access-control.clar**:
   - Manages authorized users (conservationists, authorities).
   - Functions: `add-authorized-user`, `remove-authorized-user`, `is-authorized`.

4. **species-list.clar**:
   - Maintains a list of endangered species eligible for DNA registration.
   - Functions: `add-species`, `remove-species`, `get-species-details`.

5. **audit-trail.clar**:
   - Logs all actions (registrations, updates, verifications) for transparency.
   - Functions: `log-action`, `get-audit-trail`.

6. **provenance-verification.clar**:
   - Verifies the authenticity and origin of a DNA sample.
   - Functions: `verify-provenance`, `get-provenance-details`.

7. **duplicate-check.clar**:
   - Prevents duplicate DNA registrations using hash checks.
   - Functions: `check-duplicate`, `get-registered-hashes`.

8. **admin-controls.clar**:
   - Manages admin-level operations (e.g., contract upgrades, emergency stops).
   - Functions: `set-admin`, `toggle-emergency-stop`.

## 🚀 Getting Started

### Prerequisites
- Stacks blockchain environment (e.g., Hiro Developer Tools).
- Clarity development setup (Clarinet for local testing).
- A wallet with STX tokens for transaction fees.

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/endangered-species-dna.git
   ```
2. Install Clarinet:
   ```bash
   npm install -g @hirosystems/clarinet
   ```
3. Deploy contracts to a local Stacks testnet:
   ```bash
   clarinet test
   ```

### Usage
1. **Register a DNA Sample**:
   - Call `register-dna` with the DNA hash, species name, sample ID, and collection details.
   - Example: `(contract-call? .dna-registry register-dna "dna-hash-123" "Panthera tigris" "sample-001" "2025-09-29" "Kenya")`
2. **Verify Provenance**:
   - Call `verify-dna` with the DNA hash to check its registration.
   - Example: `(contract-call? .dna-registry verify-dna "dna-hash-123")`
3. **Check Audit Trail**:
   - Retrieve the sample’s history using `get-audit-trail`.
   - Example: `(contract-call? .audit-trail get-audit-trail "sample-001")`

## 🛡️ Security Considerations
- **Access Control**: Only authorized users can register or update DNA records.
- **Immutable Records**: DNA hashes are stored immutably to ensure tamper-proof provenance.
- **Emergency Stop**: Admins can pause operations in case of vulnerabilities.
- **Duplicate Prevention**: The `duplicate-check` contract ensures unique DNA registrations.

## 🌟 Why This Matters
Illegal trade of endangered species is a global crisis, with poaching and trafficking threatening biodiversity. This decentralized DNA database empowers conservationists and authorities to:
- Verify the origin of species in trade.
- Prevent illegal activities with transparent, immutable records.
- Foster global collaboration in conservation efforts.

## 📜 License
MIT License
