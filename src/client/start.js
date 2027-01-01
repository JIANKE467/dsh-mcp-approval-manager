/* MCP Manager (dsh-mcp-approval-manager) — Web management page. */
window.__ModuleLoader__.load({
  id: 'dsh-mcp-approval-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'mcp-approval-manager'
    const API = '/mcp-approval-manager/api'
