#!/usr/bin/env bash
# Run from the project root (claude-build-event/). Requires Node 18+.
# Review each skill's SKILL.md before trusting it: skills are instructions your agent will follow.
set -e

echo "==> 1. Anthropic official skills (frontend-design is the most-installed Claude design skill)"
npx -y skills add anthropics/skills --skill frontend-design --agent claude-code
npx -y skills add anthropics/skills --skill canvas-design --agent claude-code
npx -y skills add anthropics/skills --skill algorithmic-art --agent claude-code

echo "==> 2. Motion and interaction polish"
npx -y skills add lottiefiles/motion-design-skill --skill motion-design --agent claude-code
npx -y skills add emilkowalski/skill --agent claude-code

echo "==> 3. 3D and animation stack (run these INSIDE Claude Code, they are slash commands):"
cat <<'EOF'
  /plugin marketplace add freshtechbro/claudedesignskills
  /plugin install react-three-fiber
  /plugin install threejs-webgl
  /plugin install gsap-scrolltrigger
EOF

echo "==> 4. MCP servers"
echo "  21st.dev Magic: get a key at https://21st.dev/magic/console then run:"
echo "    npx @21st-dev/cli@latest install claude --api-key <YOUR_KEY>"
echo "  Blender MCP (optional, for hero GLB assets): https://github.com/ahujasid/blender-mcp"

echo "==> 5. 3D runtime libraries for the project"
npm install @react-three/fiber @react-three/drei @react-three/postprocessing maath gsap

echo "Done. Restart Claude Code, then paste AGENT-BRIEF.md."
