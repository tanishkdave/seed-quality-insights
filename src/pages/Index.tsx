import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Loader2, CheckCircle, AlertCircle, Sprout } from "lucide-react";

interface SeedQualityReport {
  overallGrade: string;
  germination: string;
  physicalQuality: string;
  healthAssessment: string;
  recommendations: string[];
  detailedAnalysis: string;
}

const Index = () => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [report, setReport] = useState<SeedQualityReport | null>(null);
  const { toast } = useToast();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 5MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setReport(null);
    }
  };

  const analyzeImage = async () => {
    if (!selectedImage || !imagePreview) return;

    setAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-seed-quality", {
        body: { image: imagePreview },
      });

      if (error) throw error;

      setReport(data.report);
      toast({
        title: "Analysis Complete",
        description: "Seed quality assessment has been generated",
      });
    } catch (error: any) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze seed quality",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const getGradeColor = (grade: string) => {
    if (grade.includes("Premium")) return "bg-accent text-accent-foreground";
    if (grade.includes("Certified")) return "bg-primary text-primary-foreground";
    if (grade.includes("Standard")) return "bg-secondary text-secondary-foreground";
    return "bg-muted text-muted-foreground";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sprout className="w-12 h-12 text-primary" />
            <h1 className="text-5xl font-bold text-foreground">AgriScan AI</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Advanced seed quality assessment powered by artificial intelligence
          </p>
        </header>

        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">
          <Card className="shadow-lg border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload Seed Image
              </CardTitle>
              <CardDescription>
                Upload a clear photo of your seed sample for AI-powered quality analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Seed preview"
                      className="max-h-64 mx-auto rounded-lg shadow-md"
                    />
                  ) : (
                    <div className="py-12">
                      <Upload className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-muted-foreground">Click to select an image</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        JPG, PNG up to 5MB
                      </p>
                    </div>
                  )}
                </label>
              </div>

              {selectedImage && (
                <Button
                  onClick={analyzeImage}
                  disabled={analyzing}
                  className="w-full"
                  size="lg"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing Seed Quality...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Analyze Seed Quality
                    </>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>

          {report && (
            <Card className="shadow-lg border-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Quality Assessment Report</CardTitle>
                  <Badge className={getGradeColor(report.overallGrade)} variant="outline">
                    {report.overallGrade}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                    Germination Potential
                  </h3>
                  <p className="text-foreground">{report.germination}</p>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                    Physical Quality
                  </h3>
                  <p className="text-foreground">{report.physicalQuality}</p>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                    Health Assessment
                  </h3>
                  <p className="text-foreground">{report.healthAssessment}</p>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-sm text-muted-foreground mb-2">
                    Recommendations
                  </h3>
                  <ul className="space-y-2">
                    {report.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-foreground">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {report.detailedAnalysis && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                        Detailed Analysis
                      </h3>
                      <p className="text-sm text-foreground whitespace-pre-line">
                        {report.detailedAnalysis}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {!report && !analyzing && (
            <Card className="shadow-lg border-2 bg-card/50">
              <CardHeader>
                <CardTitle>How It Works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Upload Image</h4>
                    <p className="text-sm text-muted-foreground">
                      Take a clear photo of your seed sample against a plain background
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">AI Analysis</h4>
                    <p className="text-sm text-muted-foreground">
                      Our AI examines physical characteristics, uniformity, and health indicators
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Get Report</h4>
                    <p className="text-sm text-muted-foreground">
                      Receive detailed quality assessment with actionable recommendations
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Index;
