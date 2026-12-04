<script lang="ts">
export default {
  name: "WorkspaceAuthGate",
  inheritAttrs: false,
  render() {
    return (this as any).$slots.default?.()
  }
}
</script>
