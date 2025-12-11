import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, TrendingDown, AlertTriangle, Target, Activity, Database } from 'lucide-react';
import Chart from 'react-apexcharts';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [dataStatus, setDataStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [training, setTraining] = useState(false);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [analyticsRes, statusRes] = await Promise.all([
        axios.get(`${API}/analytics`),
        axios.get(`${API}/data-status`)
      ]);
      setAnalytics(analyticsRes.data);
      setDataStatus(statusRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

  const handleGenerateData = async () => {
    setGenerating(true);
    try {
      await axios.post(`${API}/generate-data`, { num_users: 100000 });
      toast.success('Data generation started! This will take a few moments.');
      setTimeout(fetchData, 3000);
    } catch (error) {
      toast.error('Failed to generate data');
    } finally {
      setGenerating(false);
    }
  };

  const handleTrainModel = async () => {
    setTraining(true);
    try {
      const response = await axios.post(`${API}/train`, { sample_size: 50000 });
      toast.success(`Model trained successfully! Test accuracy: ${(response.data.test_accuracy * 100).toFixed(2)}%`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to train model');
    } finally {
      setTraining(false);
    }
  };

  const handleBatchPredict = async () => {
    setPredicting(true);
    try {
      const response = await axios.post(`${API}/batch-predict`, { limit: 10000 });
      toast.success(`Predicted churn for ${response.data.predicted} users`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to run predictions');
    } finally {
      setPredicting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-pulse text-xl" data-testid="loading-state">Loading analytics...</div>
      </div>
    );
  }

  const hasData = dataStatus?.total_users > 0;
  const hasModel = analytics?.model_info !== null;

  // Chart configurations
  const riskChartOptions = {
    chart: { type: 'donut', toolbar: { show: false } },
    labels: ['High Risk', 'Medium Risk', 'Low Risk'],
    colors: ['#ef4444', '#f59e0b', '#10b981'],
    legend: { position: 'bottom' },
    dataLabels: { enabled: true },
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { width: 200 },
        legend: { position: 'bottom' }
      }
    }]
  };

  const riskChartSeries = hasData && analytics?.risk_distribution
    ? [analytics.risk_distribution.high, analytics.risk_distribution.medium, analytics.risk_distribution.low]
    : [0, 0, 0];

  const featureImportanceChart = {
    chart: { type: 'bar', toolbar: { show: false } },
    plotOptions: {
      bar: { horizontal: true, distributed: true }
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: analytics?.feature_importance?.map(f => f[0]) || []
    },
    colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#6366f1', '#a855f7'],
    legend: { show: false }
  };

  const featureImportanceSeries = [{
    name: 'Importance',
    data: analytics?.feature_importance?.map(f => (f[1] * 100).toFixed(2)) || []
  }];

  return (
    <div className="space-y-8 p-6" data-testid="dashboard">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="dashboard-title">Churn Reduction System</h1>
          <p className="text-muted-foreground">ML-powered customer retention at scale</p>
        </div>
      </div>

      {/* Setup Actions */}
      {!hasData && (
        <Card className="border-blue-500 bg-blue-50 dark:bg-blue-950" data-testid="setup-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Get Started
            </CardTitle>
            <CardDescription>Generate synthetic data to begin</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleGenerateData} 
              disabled={generating}
              data-testid="generate-data-btn"
              className="w-full sm:w-auto"
            >
              {generating ? 'Generating...' : 'Generate 100K Users'}
            </Button>
          </CardContent>
        </Card>
      )}

      {hasData && !hasModel && (
        <Card className="border-purple-500 bg-purple-50 dark:bg-purple-950" data-testid="train-model-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Train Model
            </CardTitle>
            <CardDescription>Train the churn prediction model</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleTrainModel} 
              disabled={training}
              data-testid="train-model-btn"
              className="w-full sm:w-auto"
            >
              {training ? 'Training...' : 'Train Model'}
            </Button>
          </CardContent>
        </Card>
      )}

      {hasData && hasModel && (
        <div className="flex gap-3 flex-wrap">
          <Button 
            onClick={handleBatchPredict} 
            disabled={predicting}
            data-testid="batch-predict-btn"
            variant="default"
          >
            {predicting ? 'Predicting...' : 'Run Batch Predictions'}
          </Button>
          <Button 
            onClick={handleTrainModel} 
            disabled={training}
            data-testid="retrain-model-btn"
            variant="outline"
          >
            {training ? 'Retraining...' : 'Retrain Model'}
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      {hasData && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card data-testid="total-users-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="total-users-count">{dataStatus.total_users.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">Synthetic dataset</p>
            </CardContent>
          </Card>

          <Card data-testid="churn-rate-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Churn Rate</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600" data-testid="churn-rate">
                {(dataStatus.churn_rate * 100).toFixed(2)}%
              </div>
              <Progress value={dataStatus.churn_rate * 100} className="mt-2" />
            </CardContent>
          </Card>

          <Card data-testid="high-risk-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">High Risk Users</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="high-risk-count">
                {analytics?.risk_distribution?.high?.toLocaleString() || 0}
              </div>
              <p className="text-xs text-red-600 mt-1">Requires intervention</p>
            </CardContent>
          </Card>

          <Card data-testid="model-accuracy-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Model Accuracy</CardTitle>
              <Target className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600" data-testid="model-accuracy">
                {analytics?.model_info ? (analytics.model_info.test_accuracy * 100).toFixed(2) : '0'}%
              </div>
              <p className="text-xs text-muted-foreground mt-1">Test set performance</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts */}
      {hasData && hasModel && (
        <Tabs defaultValue="risk" className="space-y-4">
          <TabsList>
            <TabsTrigger value="risk" data-testid="risk-tab">Risk Distribution</TabsTrigger>
            <TabsTrigger value="features" data-testid="features-tab">Feature Importance</TabsTrigger>
          </TabsList>

          <TabsContent value="risk" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card data-testid="risk-chart-card">
                <CardHeader>
                  <CardTitle>Churn Risk Distribution</CardTitle>
                  <CardDescription>User segmentation by risk level</CardDescription>
                </CardHeader>
                <CardContent>
                  <Chart
                    options={riskChartOptions}
                    series={riskChartSeries}
                    type="donut"
                    height={300}
                  />
                </CardContent>
              </Card>

              <Card data-testid="metrics-card">
                <CardHeader>
                  <CardTitle>Key Metrics</CardTitle>
                  <CardDescription>Average user behavior</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Avg Monetary Value</span>
                      <span className="text-sm font-bold">
                        ${analytics?.average_metrics?.avg_monetary?.toFixed(2) || 0}
                      </span>
                    </div>
                    <Progress value={60} />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Avg Frequency</span>
                      <span className="text-sm font-bold">
                        {analytics?.average_metrics?.avg_frequency?.toFixed(1) || 0}
                      </span>
                    </div>
                    <Progress value={45} />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Avg Recency (days)</span>
                      <span className="text-sm font-bold">
                        {analytics?.average_metrics?.avg_recency?.toFixed(0) || 0}
                      </span>
                    </div>
                    <Progress value={50} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="features" className="space-y-4">
            <Card data-testid="feature-importance-card">
              <CardHeader>
                <CardTitle>Feature Importance</CardTitle>
                <CardDescription>Top factors influencing churn prediction</CardDescription>
              </CardHeader>
              <CardContent>
                <Chart
                  options={featureImportanceChart}
                  series={featureImportanceSeries}
                  type="bar"
                  height={350}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Model Info */}
      {hasModel && analytics?.model_info && (
        <Card data-testid="model-info-card">
          <CardHeader>
            <CardTitle>Model Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Trained:</span>
              <span className="font-medium">{new Date(analytics.model_info.trained_at).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Training Samples:</span>
              <span className="font-medium">{analytics.model_info.training_samples.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Train Accuracy:</span>
              <span className="font-medium">{(analytics.model_info.train_accuracy * 100).toFixed(2)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Test Accuracy:</span>
              <span className="font-medium">{(analytics.model_info.test_accuracy * 100).toFixed(2)}%</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
