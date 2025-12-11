import React, { useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Target, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Predict = () => {
  const [userId, setUserId] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPrediction(null);

    try {
      const response = await axios.post(`${API}/predict`, { user_id: userId });
      setPrediction(response.data);
      toast.success('Prediction complete!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level) => {
    const colors = {
      high: 'text-red-600',
      medium: 'text-yellow-600',
      low: 'text-green-600'
    };
    return colors[level] || 'text-gray-600';
  };

  const getRiskBadgeVariant = (level) => {
    const variants = {
      high: 'destructive',
      medium: 'default',
      low: 'secondary'
    };
    return variants[level] || 'outline';
  };

  return (
    <div className="space-y-6 p-6 max-w-4xl mx-auto" data-testid="predict-page">
      <div className="flex items-center gap-3">
        <Target className="h-8 w-8 text-blue-500" />
        <div>
          <h1 className="text-4xl font-bold" data-testid="predict-title">Individual Prediction</h1>
          <p className="text-muted-foreground">Predict churn probability for a specific user</p>
        </div>
      </div>

      <Card data-testid="predict-form-card">
        <CardHeader>
          <CardTitle>Enter User ID</CardTitle>
          <CardDescription>Get real-time churn prediction for any user</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePredict} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                data-testid="user-id-input"
                type="text"
                placeholder="Enter user ID (e.g., 0, 100, 1000)"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading} data-testid="predict-submit-btn" className="w-full">
              {loading ? 'Predicting...' : 'Predict Churn'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {prediction && (
        <div className="space-y-4" data-testid="prediction-result">
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>Prediction Results</span>
                <Badge variant={getRiskBadgeVariant(prediction.risk_level)} data-testid="result-risk-badge">
                  {prediction.risk_level.toUpperCase()} RISK
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground mb-2">Churn Probability</p>
                <p className={`text-6xl font-bold ${getRiskColor(prediction.risk_level)}`} data-testid="churn-probability">
                  {(prediction.churn_probability * 100).toFixed(1)}%
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">User ID</p>
                  <p className="text-lg font-semibold" data-testid="result-user-id">{prediction.user_id}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Prediction</p>
                  <p className="text-lg font-semibold">
                    {prediction.churn_prediction === 1 ? 'Will Churn' : 'Will Retain'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="user-details-card">
            <CardHeader>
              <CardTitle>User Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Country</p>
                  <p className="font-medium">{prediction.user_data.country}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Age</p>
                  <p className="font-medium">{prediction.user_data.age}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Monetary Value</p>
                  <p className="font-medium">${prediction.user_data.monetary.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Frequency</p>
                  <p className="font-medium">{prediction.user_data.frequency} sessions</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Recency</p>
                  <p className="font-medium">{prediction.user_data.recency} days</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Avg Session Duration</p>
                  <p className="font-medium">{prediction.user_data.avg_session_duration.toFixed(1)} min</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Bounce Rate</p>
                  <p className="font-medium">{(prediction.user_data.bounce_rate * 100).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total Transactions</p>
                  <p className="font-medium">{prediction.user_data.total_transactions}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Predict;
