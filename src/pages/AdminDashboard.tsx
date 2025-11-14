import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Activity, FileText, Download, Users, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AnalyticsEvent {
  id: string;
  event_type: string;
  event_data: any;
  timestamp: string;
}

interface TextSubmission {
  id: string;
  text_input: string;
  word_count: number;
  timestamp: string;
}

interface ExportEvent {
  id: string;
  export_type: string;
  text_input: string;
  mode: string;
  timestamp: string;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalTexts: 0,
    totalExports: 0,
    totalSessions: 0,
  });
  const [recentEvents, setRecentEvents] = useState<AnalyticsEvent[]>([]);
  const [recentTexts, setRecentTexts] = useState<TextSubmission[]>([]);
  const [recentExports, setRecentExports] = useState<ExportEvent[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadAnalytics();
    
    // Set up real-time updates
    const channel = supabase
      .channel('analytics-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'analytics_events'
        },
        () => {
          loadAnalytics();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAnalytics = async () => {
    // Load stats
    const [eventsCount, textsCount, exportsCount, sessionsCount] = await Promise.all([
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }),
      supabase.from('text_submissions').select('*', { count: 'exact', head: true }),
      supabase.from('export_events').select('*', { count: 'exact', head: true }),
      supabase.from('visualization_sessions').select('*', { count: 'exact', head: true }),
    ]);

    setStats({
      totalEvents: eventsCount.count || 0,
      totalTexts: textsCount.count || 0,
      totalExports: exportsCount.count || 0,
      totalSessions: sessionsCount.count || 0,
    });

    // Load recent events
    const { data: events } = await supabase
      .from('analytics_events')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(50);
    
    setRecentEvents(events || []);

    // Load recent text submissions
    const { data: texts } = await supabase
      .from('text_submissions')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(20);
    
    setRecentTexts(texts || []);

    // Load recent exports
    const { data: exports } = await supabase
      .from('export_events')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(20);
    
    setRecentExports(exports || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: 'Logged out',
      description: 'Successfully logged out of admin dashboard.',
    });
    navigate('/admin/login');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-2">Monitor ColorSphere usage and analytics</p>
          </div>
          <Button onClick={handleLogout} variant="outline">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Events</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEvents}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Text Submissions</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTexts}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Exports</CardTitle>
              <Download className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalExports}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sessions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSessions}</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Events</CardTitle>
            <CardDescription>Latest user interactions and activities</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="text-sm">{formatDate(event.timestamp)}</TableCell>
                    <TableCell className="font-medium">{event.event_type}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {JSON.stringify(event.event_data).substring(0, 100)}...
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Text Submissions */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Text Submissions</CardTitle>
            <CardDescription>Words and phrases users have created</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Text</TableHead>
                  <TableHead>Words</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTexts.map((text) => (
                  <TableRow key={text.id}>
                    <TableCell className="text-sm">{formatDate(text.timestamp)}</TableCell>
                    <TableCell className="font-medium max-w-md truncate">
                      {text.text_input.length > 50 
                        ? `${text.text_input.substring(0, 50)}...` 
                        : text.text_input}
                    </TableCell>
                    <TableCell>{text.word_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Export Events */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Exports</CardTitle>
            <CardDescription>Files and visualizations users have exported</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Text</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentExports.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell className="text-sm">{formatDate(exp.timestamp)}</TableCell>
                    <TableCell className="font-medium">{exp.export_type}</TableCell>
                    <TableCell>{exp.mode}</TableCell>
                    <TableCell className="text-sm max-w-md truncate">
                      {exp.text_input && exp.text_input.length > 50 
                        ? `${exp.text_input.substring(0, 50)}...` 
                        : exp.text_input}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
