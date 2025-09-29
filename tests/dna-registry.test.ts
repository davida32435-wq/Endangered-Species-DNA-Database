import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_DNA_HASH = 101;
const ERR_INVALID_SPECIES_NAME = 102;
const ERR_INVALID_SAMPLE_ID = 103;
const ERR_INVALID_COLLECTION_DATE = 104;
const ERR_INVALID_LOCATION = 105;
const ERR_DNA_ALREADY_EXISTS = 106;
const ERR_DNA_NOT_FOUND = 107;
const ERR_AUTHORITY_NOT_VERIFIED = 109;
const ERR_INVALID_UPDATE_PARAM = 110;
const ERR_MAX_RECORDS_EXCEEDED = 111;

interface DNARecord {
  recordId: number;
  dnaHash: string;
  speciesName: string;
  sampleId: string;
  collectionDate: string;
  collectionLocation: string;
  registeredBy: string;
  timestamp: number;
  status: boolean;
}

interface DNAUpdate {
  dnaHash: string;
  speciesName: string;
  sampleId: string;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class DNARegistryMock {
  state: {
    nextRecordId: number;
    maxRecords: number;
    registrationFee: number;
    authorityContract: string | null;
    dnaRecords: Map<string, DNARecord>;
    dnaById: Map<number, DNARecord>;
    dnaUpdates: Map<number, DNAUpdate>;
  } = {
    nextRecordId: 0,
    maxRecords: 10000,
    registrationFee: 500,
    authorityContract: null,
    dnaRecords: new Map(),
    dnaById: new Map(),
    dnaUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  reset() {
    this.state = {
      nextRecordId: 0,
      maxRecords: 10000,
      registrationFee: 500,
      authorityContract: null,
      dnaRecords: new Map(),
      dnaById: new Map(),
      dnaUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
  }

  isVerifiedAuthority(principal: string): Result<boolean> {
    return { ok: true, value: this.authorities.has(principal) };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  setMaxRecords(newMax: number): Result<boolean> {
    if (newMax <= 0) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.maxRecords = newMax;
    return { ok: true, value: true };
  }

  registerDNA(
    dnaHash: string,
    speciesName: string,
    sampleId: string,
    collectionDate: string,
    collectionLocation: string
  ): Result<number> {
    if (this.state.nextRecordId >= this.state.maxRecords) return { ok: false, value: ERR_MAX_RECORDS_EXCEEDED };
    if (!dnaHash || dnaHash.length > 64) return { ok: false, value: ERR_INVALID_DNA_HASH };
    if (!speciesName || speciesName.length > 100) return { ok: false, value: ERR_INVALID_SPECIES_NAME };
    if (!sampleId || sampleId.length > 50) return { ok: false, value: ERR_INVALID_SAMPLE_ID };
    if (collectionDate.length !== 10) return { ok: false, value: ERR_INVALID_COLLECTION_DATE };
    if (!collectionLocation || collectionLocation.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!this.isVerifiedAuthority(this.caller).value) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.dnaRecords.has(dnaHash)) return { ok: false, value: ERR_DNA_ALREADY_EXISTS };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.state.authorityContract });

    const recordId = this.state.nextRecordId;
    const record: DNARecord = {
      recordId,
      dnaHash,
      speciesName,
      sampleId,
      collectionDate,
      collectionLocation,
      registeredBy: this.caller,
      timestamp: this.blockHeight,
      status: true,
    };
    this.state.dnaRecords.set(dnaHash, record);
    this.state.dnaById.set(recordId, record);
    this.state.nextRecordId++;
    return { ok: true, value: recordId };
  }

  updateDNARecord(recordId: number, newDnaHash: string, newSpeciesName: string, newSampleId: string): Result<boolean> {
    const record = this.state.dnaById.get(recordId);
    if (!record) return { ok: false, value: false };
    if (record.registeredBy !== this.caller) return { ok: false, value: false };
    if (!newDnaHash || newDnaHash.length > 64) return { ok: false, value: false };
    if (!newSpeciesName || newSpeciesName.length > 100) return { ok: false, value: false };
    if (!newSampleId || newSampleId.length > 50) return { ok: false, value: false };
    if (this.state.dnaRecords.has(newDnaHash)) return { ok: false, value: false };

    const updated: DNARecord = { ...record, dnaHash: newDnaHash, speciesName: newSpeciesName, sampleId: newSampleId, timestamp: this.blockHeight };
    this.state.dnaRecords.delete(record.dnaHash);
    this.state.dnaRecords.set(newDnaHash, updated);
    this.state.dnaById.set(recordId, updated);
    this.state.dnaUpdates.set(recordId, { dnaHash: newDnaHash, speciesName: newSpeciesName, sampleId: newSampleId, updateTimestamp: this.blockHeight, updater: this.caller });
    return { ok: true, value: true };
  }

  getDNADetails(dnaHash: string): DNARecord | null {
    return this.state.dnaRecords.get(dnaHash) || null;
  }

  getDNAById(recordId: number): DNARecord | null {
    return this.state.dnaById.get(recordId) || null;
  }

  getDNAUpdate(recordId: number): DNAUpdate | null {
    return this.state.dnaUpdates.get(recordId) || null;
  }

  getRecordCount(): Result<number> {
    return { ok: true, value: this.state.nextRecordId };
  }

  isDNARegistered(dnaHash: string): boolean {
    return this.state.dnaRecords.has(dnaHash);
  }

  verifyDNA(dnaHash: string): Result<{ exists: boolean; speciesName: string; sampleId: string; registeredBy: string }> {
    const record = this.state.dnaRecords.get(dnaHash);
    if (!record) return { ok: true, value: { exists: false, speciesName: "", sampleId: "", registeredBy: this.caller } };
    return { ok: true, value: { exists: true, speciesName: record.speciesName, sampleId: record.sampleId, registeredBy: record.registeredBy } };
  }
}

describe("DNARegistry", () => {
  let contract: DNARegistryMock;

  beforeEach(() => {
    contract = new DNARegistryMock();
    contract.reset();
  });

  it("registers DNA successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const record = contract.getDNAById(0);
    expect(record?.dnaHash).toBe("hash123");
    expect(record?.speciesName).toBe("Panthera tigris");
    expect(record?.sampleId).toBe("sample-001");
    expect(record?.collectionDate).toBe("2025-09-29");
    expect(record?.collectionLocation).toBe("Kenya");
    expect(record?.registeredBy).toBe("ST1TEST");
    expect(record?.status).toBe(true);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate DNA hash", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    const result = contract.registerDNA("hash123", "Panthera leo", "sample-002", "2025-09-30", "Tanzania");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_DNA_ALREADY_EXISTS);
  });

  it("rejects non-authorized caller", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.caller = "ST3FAKE";
    contract.authorities = new Set();
    const result = contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects registration without authority contract", () => {
    const result = contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid DNA hash", () => {
    contract.setAuthorityContract("ST2TEST");
    const longHash = "a".repeat(65);
    const result = contract.registerDNA(longHash, "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DNA_HASH);
  });

  it("rejects invalid species name", () => {
    contract.setAuthorityContract("ST2TEST");
    const longName = "a".repeat(101);
    const result = contract.registerDNA("hash123", longName, "sample-001", "2025-09-29", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SPECIES_NAME);
  });

  it("rejects invalid sample ID", () => {
    contract.setAuthorityContract("ST2TEST");
    const longSampleId = "s".repeat(51);
    const result = contract.registerDNA("hash123", "Panthera tigris", longSampleId, "2025-09-29", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SAMPLE_ID);
  });

  it("rejects invalid collection date", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-2", "Kenya");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_COLLECTION_DATE);
  });

  it("rejects invalid location", () => {
    contract.setAuthorityContract("ST2TEST");
    const longLocation = "l".repeat(101);
    const result = contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", longLocation);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LOCATION);
  });

  it("updates DNA record successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    const result = contract.updateDNARecord(0, "hash456", "Panthera leo", "sample-002");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const record = contract.getDNAById(0);
    expect(record?.dnaHash).toBe("hash456");
    expect(record?.speciesName).toBe("Panthera leo");
    expect(record?.sampleId).toBe("sample-002");
    const update = contract.getDNAUpdate(0);
    expect(update?.dnaHash).toBe("hash456");
    expect(update?.speciesName).toBe("Panthera leo");
    expect(update?.sampleId).toBe("sample-002");
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent record", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateDNARecord(99, "hash456", "Panthera leo", "sample-002");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-registrant", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    contract.caller = "ST3FAKE";
    const result = contract.updateDNARecord(0, "hash456", "Panthera leo", "sample-002");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("verifies DNA successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    const result = contract.verifyDNA("hash123");
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({
      exists: true,
      speciesName: "Panthera tigris",
      sampleId: "sample-001",
      registeredBy: "ST1TEST",
    });
  });

  it("returns correct record count", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    contract.registerDNA("hash456", "Panthera leo", "sample-002", "2025-09-30", "Tanzania");
    const result = contract.getRecordCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks DNA existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.registerDNA("hash123", "Panthera tigris", "sample-001", "2025-09-29", "Kenya");
    expect(contract.isDNARegistered("hash123")).toBe(true);
    expect(contract.isDNARegistered("hash456")).toBe(false);
  });
});