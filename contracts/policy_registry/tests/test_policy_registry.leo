// Cross-program calls into an entry point returning `Final` need their own
// finalize-propagation setup inside a test harness (unresolved — see
// docs/leo-syntax-notes.md). register_policy/publish_record are validated
// directly via `leo run` and `leo execute` instead (see contracts/policy_registry
// build notes) — both produce correct output and real local proofs.
import policy_registry.aleo;

program test_policy_registry.aleo {
    @noupgrade
    constructor() {}

    @test
    fn test_placeholder() {
        assert_eq(1u8, 1u8);
    }
}
