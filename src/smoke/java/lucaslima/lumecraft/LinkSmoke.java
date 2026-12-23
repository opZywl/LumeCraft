package lucaslima.lumecraft;

public final class LinkSmoke {
    public static void main(String[] args) throws Exception {
        Link link=new Link();
        Thread listener=new Thread(link);
        listener.setDaemon(true);
        listener.start();
        long until=System.nanoTime()+7000000000L;
        while(System.nanoTime()<until) {
            Link.State s=link.state;
            if(s.on && s.x==.23f && s.y==.71f && s.radius==.22f && s.brightness==1.15f && s.range==27f) {
                System.out.println("Java Link OK");
                return;
            }
            Thread.sleep(12);
        }
        throw new AssertionError("No matching frame");
    }
}
