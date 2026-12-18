import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import {
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  handleJsonRpcLine,
  handleJsonRpcMessage,
  startStdioMcpServer,
  type JsonRpcErrorResponse,
  type JsonRpcSuccessResponse,
  type McpToolCallResult,
  type YangzhaiLookupResult,
  type ZiweiThreeLayerChart,
} from '../src/index.js';

function assertSuccess(res: unknown): JsonRpcSuccessResponse {
  expect(res).toBeTruthy();
  const obj = res as Record<string, unknown>;
  expect(obj['jsonrpc']).toBe('2.0');
  expect(obj['error']).toBeUndefined();
  expect(obj['result']).toBeDefined();
  return res as JsonRpcSuccessResponse;
}

function assertError(res: unknown): JsonRpcErrorResponse {
  expect(res).toBeTruthy();
  const obj = res as Record<string, unknown>;
  expect(obj['jsonrpc']).toBe('2.0');
  expect(obj['result']).toBeUndefined();
  expect(obj['error']).toBeDefined();
  return res as JsonRpcErrorResponse;
}

describe('Zero-Dependency STDIO MCP Server (JSON-RPC 2.0)', () => {
  it('handles initialize, notifications/initialized, and ping', () => {
    const initRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'vitest-client', version: '1.0.0' },
        },
      }),
    );

    expect(initRes.id).toBe(1);
    expect(initRes.result).toEqual({
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: MCP_SERVER_INFO,
    });
    expect(MCP_PROTOCOL_VERSION).toBe('2024-11-05');
    expect(MCP_SERVER_INFO).toEqual({ name: 'tianji-ziwei-mcp', version: '1.1.0' });

    // Notification without id produces no response
    const notifRes = handleJsonRpcMessage({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });
    expect(notifRes).toBeNull();

    // Ping responds with empty object
    const pingRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 'ping-1',
        method: 'ping',
      }),
    );
    expect(pingRes.id).toBe('ping-1');
    expect(pingRes.result).toEqual({});
  });

  it('lists ziwei_chart and yangzhai_hexagram tools with read-only annotations', () => {
    const listRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
      }),
    );

    const payload = listRes.result as {
      tools: Array<{
        name: string;
        description: string;
        inputSchema: Record<string, unknown>;
        annotations: { readOnlyHint: boolean; idempotentHint: boolean; openWorldHint: boolean };
      }>;
    };

    expect(payload.tools).toHaveLength(2);
    expect(payload.tools.map((t) => t.name)).toEqual(['ziwei_chart', 'yangzhai_hexagram']);
    for (const tool of payload.tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.annotations.idempotentHint).toBe(true);
      expect(tool.annotations.openWorldHint).toBe(false);
    }
  });

  it('executes ziwei_chart for 1990-05-15 DST case and clockHour Late-Zi case', () => {
    const callRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'ziwei_chart',
          arguments: {
            date: '1990-05-15',
            hour: 2,
            gender: 'male',
            years: [2026, 2027],
            calendar: 'solar',
          },
        },
      }),
    );

    const toolResult = callRes.result as McpToolCallResult;
    expect(toolResult.isError).toBe(false);
    expect(toolResult.content).toHaveLength(1);
    const chart = JSON.parse(toolResult.content[0]?.text ?? '{}') as ZiweiThreeLayerChart;

    expect(chart.meta.engine).toBe('tianji-ziwei-skill@1.1.0');
    expect(chart.meta.calendarRules.yearDivide).toBe('normal');
    expect(chart.meta.calendarWarnings.some((w) => w.code === 'CHINA_DST_1986_1991')).toBe(true);
    expect(chart.natal.chineseDate.startsWith('庚午')).toBe(true);
    expect(chart.natal.palaces).toHaveLength(12);
    expect(chart.horoscopes).toHaveLength(2);
    expect(chart.horoscopes[0]?.yearly.ganZhi).toBe('丙午');
    expect(chart.horoscopes[1]?.yearly.ganZhi).toBe('丁未');
    expect(chart.horoscopes[1]?.yearly.overlapHotspots.length).toBeGreaterThan(0);

    // clockHour=23 maps to Late-Zi (12)
    const lateZiRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'ziwei_chart',
          arguments: {
            date: '1990-05-15',
            clockHour: 23,
            gender: 'male',
            years: [2026],
          },
        },
      }),
    );
    const lateZiToolResult = lateZiRes.result as McpToolCallResult;
    expect(lateZiToolResult.isError).toBe(false);
    const lateZiChart = JSON.parse(lateZiToolResult.content[0]?.text ?? '{}') as ZiweiThreeLayerChart;
    expect(lateZiChart.meta.input.timeIndex).toBe(12);
    expect(lateZiChart.meta.calendarWarnings.some((w) => w.code === 'LATE_ZI_DAY_ROLLOVER')).toBe(true);
  });

  it('executes yangzhai_hexagram for 二女 + 正南 -> 第30卦 离为火 (归位, 午宫)', () => {
    const callRes = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'yangzhai_hexagram',
          arguments: {
            role: '二女',
            direction: '正南',
          },
        },
      }),
    );

    const toolResult = callRes.result as McpToolCallResult;
    expect(toolResult.isError).toBe(false);
    const data = JSON.parse(toolResult.content[0]?.text ?? '{}') as YangzhaiLookupResult;

    expect(data.hexagram.number).toBe(30);
    expect(data.hexagram.name).toBe('离为火');
    expect(data.isProperPosition).toBe(true);
    expect(data.positionStatus).toBe('归位（各安其位）');
    expect(data.spatialZiweiCrossRef.earthlyBranches).toEqual(['午']);
    expect(data.spatialZiweiCrossRef.primaryBranch).toBe('午');
  });

  it('returns proper JSON-RPC errors for invalid tools, unknown methods, malformed JSON, and isError for bad tool args', () => {
    // Unknown tool -> JSON-RPC -32602 Invalid params
    const unknownTool = assertError(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: { name: 'nonexistent_tool', arguments: {} },
      }),
    );
    expect(unknownTool.error.code).toBe(-32602);
    expect(unknownTool.error.message).toContain('Unknown tool');

    // Unknown method -> JSON-RPC -32601 Method not found
    const unknownMethod = assertError(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 7,
        method: 'resources/list',
      }),
    );
    expect(unknownMethod.error.code).toBe(-32601);

    // Malformed JSON -> JSON-RPC -32700 Parse error
    const parseErr = assertError(handleJsonRpcLine('{not valid json'));
    expect(parseErr.error.code).toBe(-32700);
    expect(parseErr.id).toBeNull();

    // Missing hour/clockHour -> tool-level isError: true
    const badArgs = assertSuccess(
      handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: {
          name: 'ziwei_chart',
          arguments: { date: '1990-05-15', gender: 'male' },
        },
      }),
    );
    const badArgsResult = badArgs.result as McpToolCallResult;
    expect(badArgsResult.isError).toBe(true);
    expect(badArgsResult.content[0]?.text).toContain('hour');
  });

  it('streams newline-delimited JSON-RPC over readline STDIO transport', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const chunks: string[] = [];
    output.on('data', (chunk: Buffer) => {
      chunks.push(chunk.toString('utf8'));
    });

    const rl = startStdioMcpServer(input, output);
    const closed = new Promise<void>((resolveClose) => {
      rl.on('close', () => resolveClose());
    });

    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })}\n`);
    input.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' })}\n`);
    input.end();

    await closed;

    const lines = chunks
      .join('')
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as JsonRpcSuccessResponse);
    expect(lines).toHaveLength(2);
    expect(lines[0]?.id).toBe(1);
    expect(lines[1]?.id).toBe(2);
  });

  it('responds end-to-end when spawned as a real child process (dist/mcp.js)', async () => {
    const distMcpPath = resolve(process.cwd(), 'dist/mcp.js');
    if (!existsSync(distMcpPath)) {
      return;
    }

    const child = spawn(process.execPath, [distMcpPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    const requests = [
      { jsonrpc: '2.0', id: 10, method: 'initialize', params: {} },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 11, method: 'tools/list' },
      {
        jsonrpc: '2.0',
        id: 12,
        method: 'tools/call',
        params: { name: 'yangzhai_hexagram', arguments: { role: '二女', direction: '正南' } },
      },
      {
        jsonrpc: '2.0',
        id: 13,
        method: 'tools/call',
        params: { name: 'invalid_tool', arguments: {} },
      },
    ];

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();

    const exitCode = await new Promise<number | null>((resolveExit, rejectExit) => {
      child.on('error', rejectExit);
      child.on('close', (code) => resolveExit(code));
    });

    expect(exitCode).toBe(0);
    expect(stderr).toBe('');

    const responses = stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as JsonRpcSuccessResponse | JsonRpcErrorResponse);

    expect(responses).toHaveLength(4);
    expect(responses[0]?.id).toBe(10);
    expect(responses[1]?.id).toBe(11);
    expect(responses[2]?.id).toBe(12);
    const errResp = assertError(responses[3]);
    expect(errResp.id).toBe(13);
    expect(errResp.error.code).toBe(-32602);
  });
});
