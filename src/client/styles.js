    /* ------------------------------------------------------------------- css */
    const CSS = `
.mcpa-page{height:100%;overflow:auto;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:28px clamp(16px,4vw,40px) 48px;font-size:13px;line-height:20px}
.mcpa-wrap{max-width:1040px;margin:0 auto}
.mcpa-head{display:flex;gap:16px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.mcpa-title{font-size:24px;line-height:32px;font-weight:600;margin:0;letter-spacing:-.01em}
.mcpa-sub{margin:4px 0 0;color:var(--dsw-alias-label-secondary);max-width:760px}
.mcpa-head-actions{display:flex;gap:8px;align-items:center}
.mcpa-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-top:20px}
.mcpa-tab{appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-weight:500;padding:9px 12px;margin-bottom:-1px;cursor:pointer;border-radius:8px 8px 0 0}
.mcpa-tab:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1)}
.mcpa-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary)}
.mcpa-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.mcpa-tab-count{display:inline-block;margin-left:6px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.mcpa-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:9px;padding:6px 11px;font:inherit;font-size:12px;line-height:18px;font-weight:500;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.mcpa-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.mcpa-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-btn:disabled{opacity:.5;cursor:default}
.mcpa-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:var(--dsw-alias-bg-base)}
.mcpa-btn-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);filter:brightness(1.06)}
.mcpa-btn-danger{color:var(--dsw-alias-state-error-primary)}
.mcpa-btn-ghost{border-color:transparent;background:transparent;padding-left:6px;padding-right:6px}
.mcpa-link{appearance:none;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;padding:2px 0;text-decoration:none}
.mcpa-link:hover{text-decoration:underline}
.mcpa-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:4px}
.mcpa-link-danger{color:var(--dsw-alias-state-error-primary)}
.mcpa-link-muted{color:var(--dsw-alias-label-secondary)}
.mcpa-notice{margin-top:14px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;display:flex;gap:12px;align-items:flex-start;justify-content:space-between;background:var(--dsw-alias-bg-layer-1)}
.mcpa-notice--ok{border-color:var(--dsw-alias-state-success-primary)}
.mcpa-notice--error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.mcpa-notice--warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.mcpa-notice-text{min-width:0;overflow-wrap:anywhere}
.mcpa-info{margin-top:14px;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.mcpa-info p{margin:0}
.mcpa-info p+p{margin-top:6px}
.mcpa-info-warning{color:var(--dsw-alias-state-error-primary);font-weight:500}
.mcpa-section{margin-top:18px}
.mcpa-section-head{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:8px}
.mcpa-section-title{font-size:15px;font-weight:600;line-height:24px;margin:0}
.mcpa-search{display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap}
.mcpa-search-input{flex:1;min-width:200px}
.mcpa-input,.mcpa-textarea,.mcpa-select{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:7px 9px}
.mcpa-textarea{resize:vertical;min-height:58px}
.mcpa-input:focus,.mcpa-textarea:focus,.mcpa-select:focus{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px;border-color:transparent}
.mcpa-card{border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.mcpa-card+.mcpa-card{margin-top:10px}
.mcpa-group-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mcpa-group-name{font-size:13px;font-weight:600}
.mcpa-group-meta{color:var(--dsw-alias-label-secondary);font-size:12px;margin-left:auto}
.mcpa-tool{display:flex;gap:16px;padding:14px 16px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.mcpa-tool:last-child{border-bottom:0}
.mcpa-tool-main{flex:1;min-width:0}
.mcpa-tool-title{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-tool-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:13px;font-weight:600;overflow-wrap:anywhere}
.mcpa-tool-desc{margin:4px 0 0;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;white-space:pre-wrap;max-height:60px;overflow:hidden}
.mcpa-tool-links{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px}
.mcpa-tool-side{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.mcpa-side-label{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mcpa-switch{position:relative;flex:none;width:34px;height:20px;padding:0;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);cursor:pointer;transition:background .15s,border-color .15s}
.mcpa-switch::after{content:"";position:absolute;top:1px;left:1px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));transition:transform .15s,background .15s}
.mcpa-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);border-color:transparent}
.mcpa-switch[aria-checked="true"]::after{transform:translateX(14px);background:var(--dsw-alias-bg-base)}
.mcpa-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-switch:disabled{opacity:.5;cursor:default}
.mcpa-params{margin-top:6px}
.mcpa-params-summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;user-select:none}
.mcpa-params-summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mcpa-params-list{margin:6px 0 0;padding-left:18px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px}
.mcpa-params-list li{margin:2px 0;overflow-wrap:anywhere}
.mcpa-params-list code{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-primary)}
.mcpa-param-type,.mcpa-param-req{color:var(--dsw-alias-label-secondary)}
.mcpa-param-req{color:var(--dsw-alias-state-warn-primary)}
.mcpa-note{margin-top:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.mcpa-note-hint{margin:0 0 8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px;overflow-wrap:anywhere}
.mcpa-field{display:flex;flex-direction:column;gap:4px;margin-top:10px}
.mcpa-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mcpa-field-hint{margin:2px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:18px}
.mcpa-row-actions{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}
.mcpa-inline-error{margin-top:8px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.mcpa-empty{padding:36px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}
.mcpa-empty-title{color:var(--dsw-alias-label-primary);font-weight:600;font-size:14px;margin-bottom:4px}
.mcpa-center{padding:40px 0;text-align:center;color:var(--dsw-alias-label-secondary)}
.mcpa-footer{margin-top:24px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;text-align:center}
.mcpa-chip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 8px;font-size:11px;line-height:18px;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.mcpa-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);display:inline-block;flex:none}
.mcpa-chip--ok{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.mcpa-chip--ok .mcpa-dot{background:var(--dsw-alias-state-success-primary)}
.mcpa-chip--warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.mcpa-chip--warn .mcpa-dot{background:var(--dsw-alias-state-warn-primary)}
.mcpa-chip--error{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.mcpa-chip--error .mcpa-dot{background:var(--dsw-alias-state-error-primary)}
.mcpa-chip--idle .mcpa-dot{background:var(--dsw-alias-state-idle-primary)}
.mcpa-badge{display:inline-block;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:0 6px;font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.mcpa-server{padding:14px 16px}
.mcpa-server-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.mcpa-server-name{font-size:14px;font-weight:600;overflow-wrap:anywhere}
.mcpa-server-head .mcpa-chip{margin-left:auto}
.mcpa-server-meta{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:8px;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow-wrap:anywhere}
.mcpa-error-text{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere;width:100%}
.mcpa-server-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.mcpa-auth{margin-top:10px;padding:10px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px}
.mcpa-auth-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:500}
.mcpa-auth-url{margin-top:6px;font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.mcpa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.42);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}
.mcpa-dialog{width:min(680px,100%);max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1));border:1px solid var(--dsw-alias-border-l2);border-radius:16px;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.mcpa-dialog-head{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.mcpa-dialog-title{font-size:17px;line-height:26px;font-weight:600;margin:0}
.mcpa-kv{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.mcpa-kv-row{display:flex;gap:6px;align-items:center}
.mcpa-kv-row .mcpa-input{flex:1;min-width:0}
.mcpa-kv-key{flex:0 0 34%}
.mcpa-kv-remove{flex:none}
.mcpa-check{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:13px}
.mcpa-check input{margin-top:3px}
.mcpa-preview{margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.mcpa-import-textarea{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;min-height:180px;white-space:pre;overflow:auto}
.mcpa-import-list{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.mcpa-import-item{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:8px 10px;background:var(--dsw-alias-bg-base)}
.mcpa-import-item-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-import-item-name{font-weight:600;overflow-wrap:anywhere}
.mcpa-import-item-meta{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.mcpa-import-item-warning{margin-top:4px;color:var(--dsw-alias-state-warn-primary);font-size:12px;overflow-wrap:anywhere}
.mcpa-import-errors{margin:6px 0 0;padding-left:18px;color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.mcpa-radio{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:13px}
.mcpa-radio input{margin-top:3px}
.mcpa-radio-hint{margin:2px 0 0 24px;color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.mcpa-offline .mcpa-tool{padding:10px 16px}
.mcpa-overview{display:flex;gap:8px 16px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:8px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-overview-main{color:var(--dsw-alias-label-primary);font-weight:500}
.mcpa-overview-failed{color:var(--dsw-alias-state-error-primary)}
.mcpa-help{margin-top:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:8px 12px;background:var(--dsw-alias-bg-layer-1)}
.mcpa-help>summary{cursor:pointer;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mcpa-help-body p{margin:8px 0 0;color:var(--dsw-alias-label-secondary)}
.mcpa-page-hint{margin:12px 0 0;color:var(--dsw-alias-label-secondary)}
.mcpa-warn-short{margin:6px 0 0;color:var(--dsw-alias-state-error-primary);font-weight:500}
.mcpa-advanced-toggle{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mcpa-title-text{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mcpa-tool-desc--simple{max-height:40px}
.mcpa-tool-details{margin-top:6px}
.mcpa-details-summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-details-body{margin-top:6px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.mcpa-detail-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-detail-row+.mcpa-detail-row{margin-top:6px}
.mcpa-side-hint{font-size:11px;color:var(--dsw-alias-label-secondary);max-width:200px;text-align:right}
.mcpa-note-preview{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}
.mcpa-more>summary{list-style:none;cursor:pointer}
.mcpa-more>summary::-webkit-details-marker{display:none}
.mcpa-more-menu{display:flex;flex-direction:column;gap:6px;margin-top:6px;padding:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);min-width:150px}
.mcpa-more-menu .mcpa-btn{justify-content:flex-start}
.mcpa-actions-primary{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
.mcpa-error-block{margin-top:8px;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.mcpa-error-block details{margin-top:4px;color:var(--dsw-alias-label-secondary)}
.mcpa-error-block pre{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}
.mcpa-banner{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:14px;padding:10px 12px;border:1px solid var(--dsw-alias-state-success-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.mcpa-choice-list{display:grid;gap:10px;margin-top:12px}
.mcpa-choice{appearance:none;text-align:left;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:12px 14px;cursor:pointer;font:inherit;color:var(--dsw-alias-label-primary)}
.mcpa-choice:hover{background:var(--dsw-alias-bg-layer-2)}
.mcpa-choice-title{font-size:14px;font-weight:600;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mcpa-choice-desc{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px}
.mcpa-choice-primary{border-color:var(--dsw-alias-brand-primary)}
.mcpa-recommend{font-size:11px;color:var(--dsw-alias-brand-primary);border:1px solid var(--dsw-alias-brand-primary);border-radius:999px;padding:0 6px}
.mcpa-advanced{border-top:1px solid var(--dsw-alias-border-l1);margin-top:14px;padding-top:8px}
.mcpa-advanced>summary{cursor:pointer;font-size:13px;font-weight:500}
.mcpa-advanced-body{margin-top:6px}
.mcpa-subsection{margin-top:12px;font-weight:600;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-option{display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mcpa-option select,.mcpa-date{width:auto;max-width:100%}
.mcpa-file{position:relative;overflow:hidden}
.mcpa-file input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}
.mcpa-file:focus-within{outline:2px solid var(--dsw-alias-brand-primary)}
.mcpa-page summary{cursor:pointer;overflow-wrap:anywhere}
.mcpa-page .mcpa-row-actions,.mcpa-page .mcpa-tabs,.mcpa-page .mcpa-server-head,.mcpa-page .mcpa-group-head,.mcpa-search{flex-wrap:wrap}
.mcpa-settings{margin:12px 0}
.mcpa-page{color-scheme:inherit;overflow-wrap:anywhere}
.mcpa-page input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary)}
.mcpa-page .mcpa-tool-title{flex-wrap:wrap}
@media (max-width:640px){
  .mcpa-page .mcpa-head,.mcpa-page .mcpa-overview{align-items:flex-start;flex-direction:column;gap:10px}
  .mcpa-page .mcpa-tab{padding-inline:7px}
  .mcpa-page .mcpa-input,.mcpa-page .mcpa-select,.mcpa-page .mcpa-option{min-width:0;max-width:100%}
  .mcpa-page .mcpa-group-name{width:100%}
  .mcpa-page{padding:16px 14px 32px}
  .mcpa-title{font-size:21px;line-height:28px}
  .mcpa-tool{flex-direction:column;gap:8px}
  .mcpa-tool-side{flex-direction:row;align-items:center;justify-content:space-between;width:100%}
  .mcpa-group-meta{margin-left:0}
  .mcpa-kv-row{flex-wrap:wrap}
  .mcpa-kv-key{flex:1 1 100%}
  .mcpa-dialog{padding:16px}
}
`
