import type { DevnetLaunchProof } from "../types/brim";

export const METEORA_DBC_PROGRAM_ID = "dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN";
export const DEMO_DEVNET_WALLET = "DHFfnzU4GhmbVjZurFUhd7RrWAirmBWuKexsL1N5GN6Q";

/** Verified real Solana Devnet launch of Brim Shipmas Cup (BRIMC). */
export const VERIFIED_DEVNET_PROOF: DevnetLaunchProof = {
  "network": "solana-devnet",
  "contestName": "Brim Shipmas Cup",
  "tokenSymbol": "BRIMC",
  "payerWallet": "DHFfnzU4GhmbVjZurFUhd7RrWAirmBWuKexsL1N5GN6Q",
  "configAddress": "89BhqdBzCFB8J2uxJBv3bTDUWeiNMKBe2M5Zo7rs6iTT",
  "poolAddress": "FT2PJzbUt5ivCJteaYXUZ4Py96GTfMJRx8Q8DuF4frMa",
  "baseMint": "E1U1NiLMijUZPAZTaVQkmpg3ZqLnfPEUVpPjrgGWmrn5",
  "quoteMint": "So11111111111111111111111111111111111111112",
  "prizePoolWallet": "3vxLyedSPCuNoe4D7kb5j3qXhJ8JoLnUrNatAjPPKnN4",
  "createConfigTx": "3HVD19YGrMZWyNZMzaNhEWsCUUf8U4uZNhGfA3BseNrpKzgBJmuzveL6GWoUEnB7w5pGtRH2hvUX481zh3GrAbkk",
  "createPoolTx": "4Efs6hLyN5Uiw422ptWx9cxDMdS5wJy5uuBSqCRt3SRDrnuwQpwnFcyrWZspSXj7MsD4AdFfqiJrzWEUMWHeP8qf",
  "timestamp": "2026-12-28T20:16:36.286Z",
  "solscan": {
    "createConfigTx": "https://solscan.io/tx/3HVD19YGrMZWyNZMzaNhEWsCUUf8U4uZNhGfA3BseNrpKzgBJmuzveL6GWoUEnB7w5pGtRH2hvUX481zh3GrAbkk?cluster=devnet",
    "createPoolTx": "https://solscan.io/tx/4Efs6hLyN5Uiw422ptWx9cxDMdS5wJy5uuBSqCRt3SRDrnuwQpwnFcyrWZspSXj7MsD4AdFfqiJrzWEUMWHeP8qf?cluster=devnet",
    "configAddress": "https://solscan.io/account/89BhqdBzCFB8J2uxJBv3bTDUWeiNMKBe2M5Zo7rs6iTT?cluster=devnet",
    "poolAddress": "https://solscan.io/account/FT2PJzbUt5ivCJteaYXUZ4Py96GTfMJRx8Q8DuF4frMa?cluster=devnet",
    "baseMint": "https://solscan.io/account/E1U1NiLMijUZPAZTaVQkmpg3ZqLnfPEUVpPjrgGWmrn5?cluster=devnet",
    "prizePoolWallet": "https://solscan.io/account/3vxLyedSPCuNoe4D7kb5j3qXhJ8JoLnUrNatAjPPKnN4?cluster=devnet"
  }
};
