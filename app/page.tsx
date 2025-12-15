'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FaChevronDown, FaChevronUp, FaCopy, FaDownload, FaRedoAlt, FaExclamationCircle } from 'react-icons/fa'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Architecture {
  problem_type?: string
  architecture_type?: string
  agents?: {
    total_count?: number
    manager?: { count: number; description: string }
    specialized_agents?: Array<{ name: string; specialization: string; description: string }>
  }
  knowledge_bases?: {
    count?: number
    items?: Array<{ name: string; type: string; estimated_tokens?: number }>
  }
  tools?: {
    count?: number
    items?: string[]
  }
  sessions?: {
    concurrent_sessions?: number
    avg_messages_per_session?: number
    session_duration_minutes?: number
  }
  rai_requirements?: string[]
  monthly_interaction_estimate?: number
  reasoning?: string
}

interface CostData {
  creation_costs?: {
    agents?: { quantity: number; unit_cost: number; total: number }
    knowledge_bases?: { quantity: number; unit_cost: number; total: number }
    tools?: { quantity: number; unit_cost: number; total: number }
    sessions?: { quantity: number; unit_cost: number; total: number }
    total_creation_cost?: number
  }
  per_interaction_costs?: {
    base_execution?: { per_interaction: number; description: string }
    kb_retrieval?: { per_interaction: number; description: string }
    tool_costs?: { per_interaction: number; description: string }
    total_per_interaction?: number
  }
  token_costs?: {
    input_tokens_per_interaction?: number
    output_tokens_per_interaction?: number
    model_tier?: string
    input_cost_per_interaction?: number
    output_cost_per_interaction?: number
    total_token_cost_per_interaction?: number
  }
  monthly_projections?: {
    monthly_interactions?: number
    monthly_interaction_costs?: number
    monthly_token_costs?: number
    total_monthly_cost?: number
    annual_cost?: number
  }
  cost_breakdown?: {
    one_time?: number
    recurring_monthly?: number
    cost_per_interaction?: number
    payback_period_months?: number
  }
  recommendations?: string[]
}

export default function CreditCalculator() {
  const [problemStatement, setProblemStatement] = useState(
    'HR onboarding assistant with document knowledge base and Slack notifications'
  )
  const [monthlyInteractions, setMonthlyInteractions] = useState(500)
  const [avgTokens, setAvgTokens] = useState('1000')
  const [modelTier, setModelTier] = useState('gpt-5-mini')
  const [architecture, setArchitecture] = useState<Architecture | null>(null)
  const [costs, setCosts] = useState<CostData | null>(null)
  const [loading, setLoading] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    architecture: true,
    costs: true,
    recommendations: false,
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const handleCalculate = async () => {
    setLoading(true)
    setArchitecture(null)
    setCosts(null)

    try {
      const coordinatorPrompt = `User wants to build: "${problemStatement}"
Expected monthly interactions: ${monthlyInteractions}
Average tokens per interaction: ${avgTokens}
Preferred model tier: ${modelTier}

First, analyze this problem and design the optimal agent architecture. Then calculate the costs based on the architecture using Lyzr pricing.

Return a JSON response with:
{
  "architecture": { ... architecture details from Architecture Designer ... },
  "costs": { ... cost breakdown from Cost Calculator ... }
}`

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: coordinatorPrompt,
          agent_id: 'COORDINATOR_AGENT_ID',
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const parsed = data.response
        if (parsed.architecture) {
          setArchitecture(parsed.architecture)
        }
        if (parsed.costs) {
          setCosts(parsed.costs)
        }
        if (!parsed.architecture || !parsed.costs) {
          console.warn('Partial response received:', parsed)
        }
      } else {
        console.error('API Error:', data)
      }
    } catch (error) {
      console.error('Error calling API:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setProblemStatement('')
    setArchitecture(null)
    setCosts(null)
  }

  const handleCopyToClipboard = () => {
    const summary = generateSummary()
    navigator.clipboard.writeText(summary)
  }

  const handleExportPDF = () => {
    const summary = generateSummary()
    const element = document.createElement('a')
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(summary))
    element.setAttribute('download', 'credit-estimate.txt')
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const generateSummary = (): string => {
    let summary = 'LYZR CREDIT CALCULATOR ESTIMATE\n'
    summary += '================================\n\n'
    summary += `Problem Statement: ${problemStatement}\n`
    summary += `Monthly Interactions: ${monthlyInteractions}\n`
    summary += `Model Tier: ${modelTier}\n\n`

    if (architecture) {
      summary += 'ARCHITECTURE DESIGN\n'
      summary += '-------------------\n'
      summary += `Problem Type: ${architecture.problem_type || 'N/A'}\n`
      summary += `Architecture Type: ${architecture.architecture_type || 'N/A'}\n`
      if (architecture.agents?.total_count) {
        summary += `Total Agents: ${architecture.agents.total_count}\n`
      }
      if (architecture.knowledge_bases?.count) {
        summary += `Knowledge Bases: ${architecture.knowledge_bases.count}\n`
      }
      if (architecture.tools?.count) {
        summary += `Tools: ${architecture.tools.count}\n`
      }
      summary += '\n'
    }

    if (costs) {
      summary += 'COST BREAKDOWN\n'
      summary += '---------------\n'
      if (costs.creation_costs?.total_creation_cost) {
        summary += `One-time Creation Cost: ${costs.creation_costs.total_creation_cost} credits\n`
      }
      if (costs.monthly_projections?.total_monthly_cost) {
        summary += `Monthly Cost: ${costs.monthly_projections.total_monthly_cost} credits\n`
      }
      if (costs.monthly_projections?.annual_cost) {
        summary += `Annual Cost: ${costs.monthly_projections.annual_cost} credits\n`
      }
    }

    return summary
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur supports-[backdrop-filter]:bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
                Lyzr Credit Calculator
              </h1>
              <p className="text-slate-400 mt-1">Transform your app idea into precise cost estimates</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel: Input */}
          <div className="lg:col-span-1">
            <Card className="border-slate-700 bg-slate-800/50 backdrop-blur sticky top-8">
              <CardHeader>
                <CardTitle className="text-cyan-400">Calculate Credits</CardTitle>
                <CardDescription className="text-slate-400">Describe your app idea</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Problem Statement */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Problem Statement</label>
                  <Textarea
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    placeholder="Describe your app idea..."
                    className="resize-none h-32 bg-slate-950 border-slate-600 text-slate-100 placeholder-slate-500"
                    maxLength={500}
                  />
                  <div className="text-xs text-slate-400 text-right">{problemStatement.length}/500</div>
                </div>

                {/* Monthly Interactions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-300">Monthly Interactions</label>
                    <span className="text-lg font-bold text-cyan-400">{monthlyInteractions.toLocaleString()}</span>
                  </div>
                  <Slider
                    value={[monthlyInteractions]}
                    onValueChange={(value) => setMonthlyInteractions(value[0])}
                    min={100}
                    max={100000}
                    step={100}
                    className="w-full"
                  />
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={monthlyInteractions}
                      onChange={(e) => setMonthlyInteractions(Math.max(100, Math.min(100000, parseInt(e.target.value) || 100)))}
                      className="bg-slate-950 border-slate-600 text-slate-100"
                    />
                  </div>
                </div>

                {/* Average Tokens */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Avg Tokens per Interaction</label>
                  <Select value={avgTokens} onValueChange={setAvgTokens}>
                    <SelectTrigger className="bg-slate-950 border-slate-600 text-slate-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="500">500 tokens</SelectItem>
                      <SelectItem value="1000">1000 tokens</SelectItem>
                      <SelectItem value="2000">2000 tokens</SelectItem>
                      <SelectItem value="5000">5000 tokens</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Model Preference */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Model Tier</label>
                  <Select value={modelTier} onValueChange={setModelTier}>
                    <SelectTrigger className="bg-slate-950 border-slate-600 text-slate-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="gpt-5">GPT-5</SelectItem>
                      <SelectItem value="gpt-5-mini">GPT-5 Mini</SelectItem>
                      <SelectItem value="gpt-5-nano">GPT-5 Nano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Action Buttons */}
                <Separator className="bg-slate-700" />
                <div className="space-y-2">
                  <Button
                    onClick={handleCalculate}
                    disabled={loading || !problemStatement.trim()}
                    className="w-full bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white font-semibold h-10"
                  >
                    {loading ? 'Calculating...' : 'Calculate Credits'}
                  </Button>
                  <Button
                    onClick={handleClear}
                    variant="outline"
                    className="w-full border-slate-600 text-slate-300 hover:bg-slate-800"
                  >
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel: Results */}
          <div className="lg:col-span-2 space-y-6">
            {loading && (
              <Card className="border-slate-700 bg-slate-800/50">
                <CardHeader>
                  <CardTitle className="text-cyan-400">Analyzing...</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-6 w-3/4 bg-slate-700" />
                  <Skeleton className="h-6 w-1/2 bg-slate-700" />
                  <Skeleton className="h-32 w-full bg-slate-700" />
                </CardContent>
              </Card>
            )}

            {!loading && architecture && (
              <>
                {/* Architecture Overview */}
                <Card className="border-slate-700 bg-slate-800/50 overflow-hidden">
                  <CardHeader className="cursor-pointer hover:bg-slate-800/30" onClick={() => toggleSection('architecture')}>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-cyan-400">Architecture Overview</CardTitle>
                        <CardDescription className="text-slate-400">Optimal design for your app</CardDescription>
                      </div>
                      <div className="text-slate-400">
                        {expandedSections.architecture ? <FaChevronUp size={20} /> : <FaChevronDown size={20} />}
                      </div>
                    </div>
                  </CardHeader>

                  {expandedSections.architecture && (
                    <CardContent className="space-y-6 border-t border-slate-700 pt-6">
                      {/* Architecture Type */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-sm font-medium text-slate-300">Architecture Type</span>
                          <Badge
                            variant="outline"
                            className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 uppercase text-xs"
                          >
                            {architecture.architecture_type || 'N/A'}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-400">{architecture.problem_type || 'Problem type analysis'}</p>
                      </div>

                      {/* Components */}
                      <div className="grid grid-cols-2 gap-4">
                        {architecture.agents?.total_count && (
                          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                            <div className="text-2xl font-bold text-teal-400">{architecture.agents.total_count}</div>
                            <div className="text-xs text-slate-400 mt-1">Agents</div>
                          </div>
                        )}
                        {architecture.knowledge_bases?.count !== undefined && (
                          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                            <div className="text-2xl font-bold text-cyan-400">{architecture.knowledge_bases.count}</div>
                            <div className="text-xs text-slate-400 mt-1">Knowledge Bases</div>
                          </div>
                        )}
                        {architecture.tools?.count !== undefined && (
                          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                            <div className="text-2xl font-bold text-teal-400">{architecture.tools.count}</div>
                            <div className="text-xs text-slate-400 mt-1">Tools</div>
                          </div>
                        )}
                        {architecture.sessions?.concurrent_sessions && (
                          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                            <div className="text-2xl font-bold text-cyan-400">{architecture.sessions.concurrent_sessions}</div>
                            <div className="text-xs text-slate-400 mt-1">Sessions</div>
                          </div>
                        )}
                      </div>

                      {/* Specialized Agents */}
                      {architecture.agents?.specialized_agents && architecture.agents.specialized_agents.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-slate-300 mb-3">Specialized Agents</h4>
                          <div className="space-y-2">
                            {architecture.agents.specialized_agents.map((agent, idx) => (
                              <div key={idx} className="bg-slate-900/50 rounded-lg p-3 border border-slate-700">
                                <div className="font-medium text-slate-200">{agent.name}</div>
                                <div className="text-xs text-slate-400 mt-1">{agent.description}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* RAI Requirements */}
                      {architecture.rai_requirements && architecture.rai_requirements.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-slate-300 mb-3">RAI Requirements</h4>
                          <div className="flex flex-wrap gap-2">
                            {architecture.rai_requirements.map((req, idx) => (
                              <Badge key={idx} variant="secondary" className="bg-yellow-500/10 text-yellow-300 border-yellow-500/30">
                                {req}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>

                {/* Cost Summary Card */}
                {costs && (
                  <Card className="border-slate-700 bg-gradient-to-br from-slate-800/50 to-slate-900/50 overflow-hidden">
                    <CardHeader>
                      <CardTitle className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
                        Cost Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* One-time Cost */}
                        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                          <div className="text-xs text-slate-400 mb-1">One-time Creation</div>
                          <div className="text-3xl font-bold text-cyan-400">
                            {costs.creation_costs?.total_creation_cost?.toLocaleString() || '0'}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">credits</div>
                        </div>

                        {/* Monthly Cost */}
                        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                          <div className="text-xs text-slate-400 mb-1">Monthly</div>
                          <div className="text-3xl font-bold text-teal-400">
                            {costs.monthly_projections?.total_monthly_cost?.toLocaleString() || '0'}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">credits</div>
                        </div>

                        {/* Annual Cost */}
                        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                          <div className="text-xs text-slate-400 mb-1">Annual</div>
                          <div className="text-3xl font-bold text-cyan-400">
                            {costs.monthly_projections?.annual_cost?.toLocaleString() || '0'}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">credits</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Detailed Cost Breakdown */}
                {costs && (
                  <Card className="border-slate-700 bg-slate-800/50 overflow-hidden">
                    <CardHeader className="cursor-pointer hover:bg-slate-800/30" onClick={() => toggleSection('costs')}>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-cyan-400">Cost Breakdown</CardTitle>
                          <CardDescription className="text-slate-400">Itemized cost details</CardDescription>
                        </div>
                        <div className="text-slate-400">{expandedSections.costs ? <FaChevronUp size={20} /> : <FaChevronDown size={20} />}</div>
                      </div>
                    </CardHeader>

                    {expandedSections.costs && (
                      <CardContent className="border-t border-slate-700 pt-6 space-y-6">
                        {/* Creation Costs */}
                        {costs.creation_costs && (
                          <div>
                            <h4 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                              One-time Creation Costs
                            </h4>
                            <div className="space-y-2 text-sm">
                              {costs.creation_costs.agents && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">
                                    Agents ({costs.creation_costs.agents.quantity})
                                  </span>
                                  <span className="font-mono text-teal-400">{costs.creation_costs.agents.total} cr</span>
                                </div>
                              )}
                              {costs.creation_costs.knowledge_bases && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">
                                    Knowledge Bases ({costs.creation_costs.knowledge_bases.quantity})
                                  </span>
                                  <span className="font-mono text-cyan-400">{costs.creation_costs.knowledge_bases.total} cr</span>
                                </div>
                              )}
                              {costs.creation_costs.tools && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">
                                    Tools ({costs.creation_costs.tools.quantity})
                                  </span>
                                  <span className="font-mono text-teal-400">{costs.creation_costs.tools.total} cr</span>
                                </div>
                              )}
                              {costs.creation_costs.sessions && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">
                                    Sessions ({costs.creation_costs.sessions.quantity})
                                  </span>
                                  <span className="font-mono text-cyan-400">{costs.creation_costs.sessions.total} cr</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Per-Interaction Costs */}
                        {costs.per_interaction_costs && (
                          <div>
                            <h4 className="text-sm font-semibold text-slate-300 mb-3">Per-Interaction Costs</h4>
                            <div className="space-y-2 text-sm">
                              {costs.per_interaction_costs.base_execution && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Base Execution</span>
                                  <span className="font-mono text-teal-400">
                                    {costs.per_interaction_costs.base_execution.per_interaction} cr
                                  </span>
                                </div>
                              )}
                              {costs.per_interaction_costs.kb_retrieval && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">KB Retrieval</span>
                                  <span className="font-mono text-cyan-400">
                                    {costs.per_interaction_costs.kb_retrieval.per_interaction} cr
                                  </span>
                                </div>
                              )}
                              {costs.per_interaction_costs.tool_costs && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Tools</span>
                                  <span className="font-mono text-teal-400">
                                    {costs.per_interaction_costs.tool_costs.per_interaction} cr
                                  </span>
                                </div>
                              )}
                              {costs.per_interaction_costs.total_per_interaction && (
                                <div className="flex justify-between bg-slate-800/50 p-3 rounded border border-slate-600 font-semibold">
                                  <span className="text-slate-300">Total per Interaction</span>
                                  <span className="font-mono text-cyan-400">
                                    {costs.per_interaction_costs.total_per_interaction} cr
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Token Costs */}
                        {costs.token_costs && (
                          <div>
                            <h4 className="text-sm font-semibold text-slate-300 mb-3">Token Costs ({costs.token_costs.model_tier})</h4>
                            <div className="space-y-2 text-sm">
                              {costs.token_costs.input_cost_per_interaction && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Input Tokens</span>
                                  <span className="font-mono text-teal-400">{costs.token_costs.input_cost_per_interaction} cr</span>
                                </div>
                              )}
                              {costs.token_costs.output_cost_per_interaction && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Output Tokens</span>
                                  <span className="font-mono text-cyan-400">{costs.token_costs.output_cost_per_interaction} cr</span>
                                </div>
                              )}
                              {costs.token_costs.total_token_cost_per_interaction && (
                                <div className="flex justify-between bg-slate-800/50 p-3 rounded border border-slate-600 font-semibold">
                                  <span className="text-slate-300">Total per Interaction</span>
                                  <span className="font-mono text-cyan-400">
                                    {costs.token_costs.total_token_cost_per_interaction} cr
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Monthly Projections */}
                        {costs.monthly_projections && (
                          <div>
                            <h4 className="text-sm font-semibold text-slate-300 mb-3">Monthly Projections</h4>
                            <div className="space-y-2 text-sm">
                              {costs.monthly_projections.monthly_interaction_costs && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Interaction Costs</span>
                                  <span className="font-mono text-teal-400">
                                    {costs.monthly_projections.monthly_interaction_costs} cr
                                  </span>
                                </div>
                              )}
                              {costs.monthly_projections.monthly_token_costs && (
                                <div className="flex justify-between bg-slate-900/50 p-2 rounded border border-slate-700">
                                  <span className="text-slate-400">Token Costs</span>
                                  <span className="font-mono text-cyan-400">{costs.monthly_projections.monthly_token_costs} cr</span>
                                </div>
                              )}
                              {costs.monthly_projections.total_monthly_cost && (
                                <div className="flex justify-between bg-slate-800/50 p-3 rounded border border-slate-600 font-semibold">
                                  <span className="text-slate-300">Total Monthly</span>
                                  <span className="font-mono text-teal-400">{costs.monthly_projections.total_monthly_cost} cr</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    )}
                  </Card>
                )}

                {/* Recommendations */}
                {costs?.recommendations && costs.recommendations.length > 0 && (
                  <Card className="border-slate-700 bg-slate-800/50 overflow-hidden">
                    <CardHeader className="cursor-pointer hover:bg-slate-800/30" onClick={() => toggleSection('recommendations')}>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-cyan-400">Optimization Recommendations</CardTitle>
                        </div>
                        <div className="text-slate-400">
                          {expandedSections.recommendations ? <FaChevronUp size={20} /> : <FaChevronDown size={20} />}
                        </div>
                      </div>
                    </CardHeader>

                    {expandedSections.recommendations && (
                      <CardContent className="border-t border-slate-700 pt-6">
                        <ul className="space-y-2">
                          {costs.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex gap-3 text-sm text-slate-300">
                              <span className="text-cyan-400 font-bold mt-0.5">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    )}
                  </Card>
                )}

                {/* Export Actions */}
                {costs && (
                  <div className="flex gap-3">
                    <Button
                      onClick={handleCopyToClipboard}
                      variant="outline"
                      className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
                    >
                      <FaCopy size={16} className="mr-2" />
                      Copy Summary
                    </Button>
                    <Button
                      onClick={handleExportPDF}
                      variant="outline"
                      className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
                    >
                      <FaDownload size={16} className="mr-2" />
                      Export
                    </Button>
                    <Button
                      onClick={handleCalculate}
                      variant="outline"
                      className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
                    >
                      <FaRedoAlt size={16} className="mr-2" />
                      Recalculate
                    </Button>
                  </div>
                )}
              </>
            )}

            {!loading && !architecture && (
              <Card className="border-slate-700 bg-slate-800/50 border-dashed">
                <CardContent className="pt-12 pb-12 text-center">
                  <FaExclamationCircle size={48} className="mx-auto text-slate-500 mb-4" />
                  <p className="text-slate-400">Enter your app idea and click Calculate to see the results</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
