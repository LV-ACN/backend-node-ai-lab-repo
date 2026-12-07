# Reference implementation -- Section 8 (Node track).
#
# Dependencies: pip install -r requirements.txt (in this folder, inside a venv)
# Needs a .env file in this folder with XAI_API_KEY=<your key> -- never commit it.
# Needs reservation-service already running on :8080 (Section 1), with its MCP
# tools already registered (Section 7).
#
# Run directly: python agent.py

import os
from dotenv import load_dotenv

load_dotenv()

import asyncio
from langchain.agents import create_agent
from langchain.mcp import MCPAdapter

# ---------- Configuration ----------

MCP_SERVER_URL = "http://localhost:8080/mcp"  # Node track: Streamable HTTP transport
GROK_MODEL = "xai:grok-4.7"

SYSTEM_PROMPT = (
    "You are the Reservation Domain Agent's assistant for Breezewood Hotels. "
    "Never invent a capacity, availability or booking number -- every such "
    "fact must come from calling one of your tools. If a tool call is "
    "rejected (for example, over capacity), report its reason unchanged; "
    "never retry with a different quantity on your own."
)

# ---------- Agent (built once, reused across calls) ----------

_adapter = None
_agent = None


async def _get_agent():
    global _adapter, _agent
    if _agent is None:
        _adapter = MCPAdapter(MCP_SERVER_URL)
        await _adapter.__aenter__()
        mcp_tools = await _adapter.list_tools()
        print("MCP tools:", [tool.name for tool in mcp_tools])
        _agent = create_agent(
            model=GROK_MODEL,
            tools=mcp_tools,
            system_prompt=SYSTEM_PROMPT,
        )
    return _agent


async def ask(question: str) -> str:
    """Asks the Reservation Domain Agent a question, returns its final answer text.

    Reused by app.py -- the MCP connection and agent are only built once,
    on the first call, and kept alive for every later question.
    """
    agent = await _get_agent()
    result = await agent.ainvoke({"messages": [{"role": "user", "content": question}]})
    return result["messages"][-1].content


async def _main():
    question = input("\nEnter your question: ")
    answer = await ask(question)
    print("\nAgent response:")
    print(answer)


if __name__ == "__main__":
    asyncio.run(_main())
