struct PolicyMeta {
    policy_hash: field,
    category: u8,
    version: u32,
    issuer: address,
    certified: bool,
}

struct ComplianceRecordMeta {
    policy_id: field,
    policy_hash: field,
    decision_output: field,
    input_commitment: field,
    prover: address,
    timestamp_block: u32,
}

final fn register_policy_final(
    policy_id: field,
    policy_hash: field,
    category: u8,
    version: u32,
    certified: bool,
    issuer: address,
) {
    policies.set(policy_id, PolicyMeta { policy_hash, category, version, issuer, certified });
}

final fn publish_record_final(
    record_id: field,
    policy_id: field,
    policy_hash: field,
    decision_output: field,
    input_commitment: field,
    timestamp_block: u32,
    prover: address,
) {
    records.set(record_id, ComplianceRecordMeta {
        policy_id, policy_hash, decision_output, input_commitment, prover, timestamp_block,
    });
}

program policy_registry.aleo {
    mapping policies: field => PolicyMeta;
    mapping records: field => ComplianceRecordMeta;

    @noupgrade
    constructor() {}

    fn register_policy(
        policy_id: field,
        policy_hash: field,
        category: u8,
        version: u32,
        certified: bool,
    ) -> Final {
        let issuer: address = std::ctx::caller();
        return final {
            register_policy_final(policy_id, policy_hash, category, version, certified, issuer);
        };
    }

    fn publish_record(
        record_id: field,
        policy_id: field,
        policy_hash: field,
        decision_output: field,
        input_commitment: field,
        timestamp_block: u32,
    ) -> Final {
        let prover: address = std::ctx::caller();
        return final {
            publish_record_final(record_id, policy_id, policy_hash, decision_output, input_commitment, timestamp_block, prover);
        };
    }
}
